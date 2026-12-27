import { useCallback, useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";

import Navbar from "../components/Navbar";
import Scoreboard from "../components/Scoreboard";
import Commentary from "../components/Commentary";
import Predictions from "../components/Predictions";
import Leaderboard from "../components/Leaderboard";
import FanChat from "../components/FanChat";
import AskMatch from "../components/AskMatch";
import Auth from "./Auth";

import { useAuth } from "../context/AuthContext";
import useMatchSocket from "../hooks/useMatchSocket";
import { matchAPI, getError } from "../services/api";

export default function Dashboard() {
  const { user } = useAuth();

  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [messages, setMessages] = useState([]);
  const [entries, setEntries] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [error, setError] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);

  const openLogin = () => setShowAuth(true);

  const addMessage = useCallback(message => {
    setMessages(old => {
      const merged = new Map(old.map(m => [m.id, m]));
      merged.set(message.id, message);

      return [...merged.values()]
        .sort((a, b) => a.id - b.id)
        .slice(-100);
    });
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const response = await matchAPI.leaderboard("demo");
      setEntries(response.data.leaderboard);
    } catch (err) {
      setError(getError(err));
    }
  }, []);

  const load = useCallback(async () => {
    setError("");

    try {
      const [matches, chat] = await Promise.all([
        matchAPI.matches(),
        matchAPI.chat("demo"),
      ]);

      const demo = matches.data.find(m => m.id === "demo");

      if (demo) {
        setMatch(old =>
          !old || demo.last_seq >= old.last_seq ? demo : old
        );
      }

      chat.data.messages.forEach(addMessage);
      await refreshLeaderboard();
    } catch (err) {
      setError(getError(err));
    }
  }, [addMessage, refreshLeaderboard]);

  const handleEvent = useCallback(message => {
    if (message.type === "ball") {
      setBalls(old => {
        if (old.some(b => b.seq === message.seq)) return old;

        return [...old, message].slice(-500);
      });

      setMatch(old => {
        if (old && message.seq <= old.last_seq) return old;

        const teamA = old?.team_a || "India";
        const teamB = old?.team_b || "Australia";

        return {
          id: "demo",
          team_a: teamA,
          team_b: teamB,
          status: "live",
          batting_team: message.innings % 2 ? teamA : teamB,
          innings: message.innings,
          runs: message.total_runs,
          wickets: message.total_wickets,
          legal_balls: message.legal_balls,
          overs: message.overs,
          run_rate: message.run_rate,
          last_seq: message.seq,
        };
      });
    }

    if (message.type === "commentary") {
      setBalls(old => old.map(ball =>
        ball.seq === message.seq
          ? { ...ball, commentary: message.commentary }
          : ball
      ));
    }

    if (message.type === "chat") {
      addMessage(message);
    }

    if (message.type === "leaderboard_update") {
      refreshLeaderboard();
    }
  }, [addMessage, refreshLeaderboard]);

  const { status } = useMatchSocket("demo", handleEvent);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (status === "connected") load();
  }, [status, load]);

  useEffect(() => {
    const timer = setInterval(refreshLeaderboard, 15000);
    return () => clearInterval(timer);
  }, [refreshLeaderboard]);

  async function simulate() {
    setAdminBusy(true);

    try {
      await matchAPI.simulate("demo");
    } catch (err) {
      setError(getError(err));
    } finally {
      setAdminBusy(false);
    }
  }

  return (
    <>
      <Navbar status={status} onLogin={openLogin} />

      <main className="dashboard">
        <div className="page-heading">
          <div>
            <p className="eyebrow">THE CRICKET EXPERIENCE</p>
            <h1>Match Centre</h1>
            <p className="muted">
              Live action, intelligent insights and fan predictions.
            </p>
          </div>

          {user?.role === "admin" && (
            <button
              className="secondary-button"
              onClick={simulate}
              disabled={adminBusy}
            >
              <Play size={17} /> Simulate ball
            </button>
          )}
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
            <button className="text-button" onClick={load}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        )}

        {status !== "connected" && (
          <div className="connection-warning" role="status">
            Connecting to live match. Missed deliveries will be recovered automatically.
          </div>
        )}

        <Scoreboard match={match} balls={balls} />

        <div className="dashboard-grid">
          <div className="main-column">
            <Commentary balls={balls} />
            <AskMatch />
          </div>

          <aside className="side-column">
            <Predictions
              match={match}
              balls={balls}
              onLogin={openLogin}
            />
            <Leaderboard entries={entries} />
            <FanChat
              messages={messages}
              onLogin={openLogin}
              onMessage={addMessage}
            />
          </aside>
        </div>

        <footer>
          Krikbuzz Live | AI-powered cricket match centre
          <br />
          Demonstration match - not real-world live cricket data.
        </footer>
      </main>

      {showAuth && <Auth onClose={() => setShowAuth(false)} />}
    </>
  );
}
