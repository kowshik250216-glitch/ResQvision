import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeImageWithGemini,
  runAgentsWithGemini,
  runSimulatedAgents,
  runSimulatedYoloPipeline,
} from './server/aiService';
import {
  commitAnalysisToState,
  loadState,
  resetCurrentScenario,
  saveState,
  switchScenario,
} from './server/store';
import { AgentId, DisasterScenarioId, ResourceUnit } from './src/types/disaster';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'ResQVision Command API', timestamp: new Date().toISOString() });
  });

  // Get full synchronized command center state
  app.get('/api/state', async (_req, res) => {
    try {
      const state = await loadState();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to load state' });
    }
  });

  // Switch active disaster demonstration scenario
  app.post('/api/scenario/switch', async (req, res) => {
    try {
      const { scenarioId } = req.body as { scenarioId: DisasterScenarioId };
      if (!scenarioId) {
        res.status(400).json({ error: 'scenarioId is required' });
        return;
      }
      const state = await switchScenario(scenarioId);
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Reset current scenario to clean baseline
  app.post('/api/reset', async (_req, res) => {
    try {
      const state = await resetCurrentScenario();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Analyze uploaded or sample satellite/drone image
  app.post('/api/analyze', async (req, res) => {
    try {
      const {
        imageBase64,
        mimeType,
        imageName,
        sectorName,
        mode,
        commitToDashboard,
        samplePreset,
      } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        imageName?: string;
        sectorName?: string;
        mode?: 'gemini-vision' | 'simulated-yolo';
        commitToDashboard?: boolean;
        samplePreset?: string;
      };

      const currentState = await loadState();
      const [baseLat, baseLng] = currentState.centerCoordinates;
      const offsetLat = Number((baseLat + (Math.random() - 0.5) * 0.04).toFixed(4));
      const offsetLng = Number((baseLng + (Math.random() - 0.5) * 0.04).toFixed(4));
      const targetSector = sectorName?.trim() || `Sector Recon-${currentState.analyses.length + 1}`;
      const targetName = imageName?.trim() || 'aerial_recon_frame.jpg';

      let analysis;
      if (mode === 'gemini-vision') {
        if (!imageBase64) {
          res.status(400).json({ error: 'Image data is required for live Gemini Vision analysis.' });
          return;
        }
        analysis = await analyzeImageWithGemini({
          imageBase64,
          mimeType: mimeType || 'image/jpeg',
          imageName: targetName,
          sectorName: targetSector,
          coordinates: [offsetLat, offsetLng],
        });
      } else {
        analysis = runSimulatedYoloPipeline({
          imageName: targetName,
          sectorName: targetSector,
          coordinates: [offsetLat, offsetLng],
          samplePreset,
        });
      }

      if (commitToDashboard) {
        const updatedState = await commitAnalysisToState(analysis);
        res.json({ analysis: { ...analysis, committedToDashboard: true }, state: updatedState });
        return;
      }

      currentState.analyses = [analysis, ...currentState.analyses];
      const updatedState = await saveState(currentState);
      res.json({ analysis, state: updatedState });
    } catch (err) {
      const message = (err as Error).message || 'Image analysis failed';
      res.status(500).json({ error: message });
    }
  });

  // Commit an existing analysis to the live dashboard, map, and risk engine
  app.post('/api/analyses/:id/commit', async (req, res) => {
    try {
      const state = await loadState();
      const target = state.analyses.find((a) => a.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Analysis record not found' });
        return;
      }
      const updated = await commitAnalysisToState(target);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Run multi-agent intelligence pipeline (all 7 or a specific agent)
  app.post('/api/agents/run', async (req, res) => {
    try {
      const { mode, agentId } = req.body as {
        mode?: 'gemini-vision' | 'simulated-yolo';
        agentId?: AgentId;
      };
      const state = await loadState();
      const updatedAgents =
        mode === 'gemini-vision'
          ? await runAgentsWithGemini(state, agentId)
          : runSimulatedAgents(state, agentId);

      state.agents = updatedAgents;
      const saved = await saveState(state);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Agent execution failed' });
    }
  });

  // Dispatch emergency units to a priority location
  app.post('/api/dispatch', async (req, res) => {
    try {
      const { dispatchId, zoneId, units } = req.body as {
        dispatchId?: string;
        zoneId?: string;
        units: { type: ResourceUnit['type']; count: number }[];
      };

      const state = await loadState();
      const targetDispatch = dispatchId
        ? state.dispatches.find((d) => d.id === dispatchId)
        : state.dispatches.find((d) => d.zoneId === zoneId);

      if (!targetDispatch) {
        res.status(404).json({ error: 'Dispatch target not found' });
        return;
      }

      const assigned: { type: ResourceUnit['type']; count: number }[] = [];
      for (const reqUnit of units || targetDispatch.recommendedUnits) {
        const resItem = state.resources.find((r) => r.type === reqUnit.type);
        if (!resItem || reqUnit.count <= 0) continue;
        const deployCount = Math.min(resItem.availableUnits, reqUnit.count);
        if (deployCount > 0) {
          resItem.availableUnits -= deployCount;
          resItem.deployedUnits += deployCount;
          assigned.push({ type: reqUnit.type, count: deployCount });
        }
      }

      targetDispatch.assignedUnits = [...targetDispatch.assignedUnits, ...assigned];
      targetDispatch.status = 'En Route';

      const zone = state.zones.find((z) => z.id === targetDispatch.zoneId);
      if (zone && zone.status === 'Active') {
        zone.status = 'Dispatched';
        zone.updatedAt = new Date().toISOString();
      }

      const saved = await saveState(state);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Advance dispatch lifecycle status
  app.post('/api/dispatch/:id/status', async (req, res) => {
    try {
      const { status } = req.body as {
        status: 'Pending' | 'En Route' | 'On Site' | 'Completed';
      };
      const state = await loadState();
      const target = state.dispatches.find((d) => d.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Dispatch item not found' });
        return;
      }

      target.status = status;
      const zone = state.zones.find((z) => z.id === target.zoneId);

      if (status === 'Completed') {
        // Return deployed units back to standby pool
        for (const u of target.assignedUnits) {
          const resItem = state.resources.find((r) => r.type === u.type);
          if (resItem) {
            resItem.deployedUnits = Math.max(0, resItem.deployedUnits - u.count);
            resItem.availableUnits = Math.min(resItem.totalUnits, resItem.availableUnits + u.count);
          }
        }
        if (zone) {
          zone.status = 'Stabilized';
          zone.riskLevel = zone.riskLevel === 'Critical' ? 'Moderate' : 'Low';
          zone.riskScore = Math.max(20, zone.riskScore - 35);
        }
      } else if (zone) {
        zone.status = 'Dispatched';
      }

      const saved = await saveState(state);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Dispatch relief supply to an isolated or at-risk community
  app.post('/api/isolation/:id/dispatch', async (req, res) => {
    try {
      const state = await loadState();
      const comm = state.isolationCommunities.find((c) => c.id === req.params.id);
      if (!comm) {
        res.status(404).json({ error: 'Community not found' });
        return;
      }
      comm.supplyDispatched = true;
      const saved = await saveState(state);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResQVision Command Server running at http://localhost:${PORT}`);
  });
}

startServer();
