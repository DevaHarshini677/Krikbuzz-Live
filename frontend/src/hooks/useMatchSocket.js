import { useEffect, useRef, useState } from "react";
import { WS_URL } from "../services/api";

export default function useMatchSocket(matchId, onEvent) {
  const [status, setStatus] = useState("connecting");

  const lastSeq = useRef(0);
  const handler = useRef(onEvent);

  useEffect(() => {
    handler.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    let socket;
    let retryTimer;
    let stopped = false;
    let attempts = 0;

    lastSeq.current = 0;

    function connect() {
      if (stopped) return;

      setStatus("connecting");

      socket = new WebSocket(
        `${WS_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeq.current}`
      );

      socket.onopen = () => {
        attempts = 0;
        setStatus("connected");
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === "ball") {
            if (message.seq <= lastSeq.current) return;

            if (message.seq !== lastSeq.current + 1) {
              socket.close();
              return;
            }

            lastSeq.current = message.seq;
          }

          handler.current?.(message);
        } catch (error) {
          console.error("WebSocket message error", error);
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (stopped) return;

        setStatus("reconnecting");

        const delay = Math.min(
          1000 * 2 ** attempts,
          10000
        );

        attempts += 1;

        retryTimer = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [matchId]);

  return { status, lastSeq };
}
