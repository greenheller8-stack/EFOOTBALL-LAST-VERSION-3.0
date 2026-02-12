import express from 'express';

const app = express();
const PORT = 3001;

const API_KEY = process.env.FOOTBALL_API_KEY;
const API_HOST = 'v3.football.api-sports.io';

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

app.get('/api/matches', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const response = await fetch(`https://${API_HOST}/fixtures?date=${today}`, {
      method: 'GET',
      headers: {
        'x-apisports-key': API_KEY
      }
    });
    
    const data = await response.json();
    
    if (data.errors && Object.keys(data.errors).length > 0) {
      console.error('API Error:', data.errors);
      return res.status(400).json({ error: data.errors });
    }
    
    const matches = data.response.map(fixture => ({
      id: fixture.fixture.id.toString(),
      league: fixture.league.name.toUpperCase(),
      leagueId: fixture.league.id,
      homeTeam: {
        name: fixture.teams.home.name.toUpperCase(),
        logo: fixture.teams.home.logo
      },
      awayTeam: {
        name: fixture.teams.away.name.toUpperCase(),
        logo: fixture.teams.away.logo
      },
      startTime: fixture.fixture.date,
      status: getMatchStatus(fixture.fixture.status.short),
      score: {
        home: fixture.goals.home ?? 0,
        away: fixture.goals.away ?? 0
      },
      minute: fixture.fixture.status.elapsed
    }));
    
    res.json(matches);
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

function getMatchStatus(shortStatus) {
  const liveStatuses = ['1H', '2H', 'HT', 'ET', 'P', 'BT', 'LIVE'];
  const finishedStatuses = ['FT', 'AET', 'PEN', 'AWD', 'WO'];
  
  if (liveStatuses.includes(shortStatus)) return 'LIVE';
  if (finishedStatuses.includes(shortStatus)) return 'FINISHED';
  return 'UPCOMING';
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API Server running on port ${PORT}`);
});
