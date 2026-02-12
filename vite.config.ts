import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function footballApiPlugin() {
  return {
    name: 'football-api',
    configureServer(server: any) {
      server.middlewares.use('/api/matches', async (req: any, res: any) => {
        try {
          const API_KEY = process.env.FOOTBALL_API_KEY;
          const today = new Date().toISOString().split('T')[0];

          const response = await fetch(`https://v3.football.api-sports.io/fixtures?date=${today}`, {
            method: 'GET',
            headers: {
              'x-apisports-key': API_KEY || ''
            }
          });

          const data = await response.json();

          if (data.errors && Object.keys(data.errors).length > 0) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: data.errors }));
            return;
          }

          const liveStatuses = ['1H', '2H', 'HT', 'ET', 'P', 'BT', 'LIVE'];
          const finishedStatuses = ['FT', 'AET', 'PEN', 'AWD', 'WO'];

          const matches = data.response.map((fixture: any) => ({
            id: fixture.fixture.id.toString(),
            league: fixture.league.name.toUpperCase(),
            leagueId: fixture.league.id,
            country: fixture.league.country.toUpperCase(),
            homeTeam: {
              name: fixture.teams.home.name.toUpperCase(),
              logo: fixture.teams.home.logo
            },
            awayTeam: {
              name: fixture.teams.away.name.toUpperCase(),
              logo: fixture.teams.away.logo
            },
            startTime: fixture.fixture.date,
            status: liveStatuses.includes(fixture.fixture.status.short) ? 'LIVE' :
                    finishedStatuses.includes(fixture.fixture.status.short) ? 'FINISHED' : 'UPCOMING',
            score: {
              home: fixture.goals.home ?? 0,
              away: fixture.goals.away ?? 0
            },
            minute: fixture.fixture.status.elapsed
          }));

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(matches));
        } catch (error) {
          console.error('Error fetching matches:', error);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Failed to fetch matches' }));
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 5000,
        host: '0.0.0.0',
        allowedHosts: true,
      },
      plugins: [react(), footballApiPlugin()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
