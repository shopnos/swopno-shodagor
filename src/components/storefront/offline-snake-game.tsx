"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type GameStatus = "idle" | "running" | "paused" | "gameover";

const GRID_SIZE = 14;
const TICK_MS = 165;
const STORAGE_KEY = "siyabah_snake_high_score";

const INITIAL_SNAKE: Point[] = [
  { x: 6, y: 7 },
  { x: 5, y: 7 },
  { x: 4, y: 7 },
];

const OPPOSITE: Record<Direction, Direction> = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

function readHighScore(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = Number.parseInt(raw || "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function spawnFood(snake: Point[]): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

export function OfflineSnakeGame() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 10, y: 7 });
  const [status, setStatus] = useState<GameStatus>("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => readHighScore());

  const dirRef = useRef<Direction>("RIGHT");
  const nextDirRef = useRef<Direction>("RIGHT");
  const foodRef = useRef<Point>({ x: 10, y: 7 });
  const scoreRef = useRef(0);
  const highScoreRef = useRef(highScore);

  const changeDirection = useCallback((dir: Direction) => {
    if (OPPOSITE[dirRef.current] !== dir) {
      nextDirRef.current = dir;
    }
  }, []);

  const startOrRestart = useCallback(() => {
    const nextFood = spawnFood(INITIAL_SNAKE);
    dirRef.current = "RIGHT";
    nextDirRef.current = "RIGHT";
    foodRef.current = nextFood;
    scoreRef.current = 0;
    setSnake(INITIAL_SNAKE);
    setFood(nextFood);
    setScore(0);
    setStatus("running");
  }, []);

  const togglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === "running") return "paused";
      if (prev === "paused") return "running";
      return prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      let mapped: Direction | null = null;
      if (key === "arrowup" || key === "w") mapped = "UP";
      else if (key === "arrowdown" || key === "s") mapped = "DOWN";
      else if (key === "arrowleft" || key === "a") mapped = "LEFT";
      else if (key === "arrowright" || key === "d") mapped = "RIGHT";
      if (mapped) {
        event.preventDefault();
        changeDirection(mapped);
      } else if (key === " ") {
        if (status === "running" || status === "paused") {
          event.preventDefault();
          togglePause();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [changeDirection, status, togglePause]);

  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setInterval(() => {
      setSnake((prev) => {
        const dir = nextDirRef.current;
        dirRef.current = dir;
        const head = prev[0];
        const nextHead: Point =
          dir === "UP"
            ? { x: head.x, y: head.y - 1 }
            : dir === "DOWN"
              ? { x: head.x, y: head.y + 1 }
              : dir === "LEFT"
                ? { x: head.x - 1, y: head.y }
                : { x: head.x + 1, y: head.y };

        const hitWall =
          nextHead.x < 0 ||
          nextHead.x >= GRID_SIZE ||
          nextHead.y < 0 ||
          nextHead.y >= GRID_SIZE;
        const hitSelf = prev.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

        if (hitWall || hitSelf) {
          setStatus("gameover");
          return prev;
        }

        const ateFood = nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
        const updated = ateFood ? [nextHead, ...prev] : [nextHead, ...prev.slice(0, -1)];

        if (ateFood) {
          const nextScore = scoreRef.current + 1;
          scoreRef.current = nextScore;
          setScore(nextScore);
          if (nextScore > highScoreRef.current) {
            highScoreRef.current = nextScore;
            setHighScore(nextScore);
            saveHighScore(nextScore);
          }
          const nextFood = spawnFood(updated);
          foodRef.current = nextFood;
          setFood(nextFood);
        }

        return updated;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [status]);

  const snakeSet = new Set(snake.map((p) => `${p.x},${p.y}`));
  const headKey = `${snake[0].x},${snake[0].y}`;
  const foodKey = `${food.x},${food.y}`;

  return (
    <div style={{ background: "#06452f", color: "#f8f5ee", borderRadius: "16px", padding: "1rem", width: "100%", maxWidth: "360px", margin: "0 auto", boxShadow: "0 14px 36px rgba(0, 0, 0, 0.3)", border: "1px solid #d9ad45" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem", gap: "0.5rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#d9ad45" }}>সিয়াবাহ স্নেক গেম</h2>
        <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.85rem", fontWeight: 600 }}>
          <span>স্কোর: {score}</span>
          <span style={{ color: "#d9ad45" }}>সর্বোচ্চ: {highScore}</span>
        </div>
      </div>

      <div
        role="grid"
        aria-label="সিয়াবাহ স্নেক গেম বোর্ড"
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
          gap: "2px",
          background: "#043222",
          padding: "4px",
          borderRadius: "10px",
          aspectRatio: "1 / 1",
          width: "100%",
          marginBottom: "0.75rem",
          border: "1px solid #0b6844",
        }}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, idx) => {
          const x = idx % GRID_SIZE;
          const y = Math.floor(idx / GRID_SIZE);
          const key = `${x},${y}`;
          const isHead = key === headKey;
          const isBody = snakeSet.has(key);
          const isFood = key === foodKey;
          return (
            <div
              key={key}
              style={{
                borderRadius: isFood ? "9999px" : isHead ? "4px" : "2px",
                background: isFood ? "#d9ad45" : isHead ? "#22a06b" : isBody ? "#0b6844" : "rgba(11, 104, 68, 0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.55rem",
                lineHeight: 1,
                color: "#06452f",
              }}
            >
              {isFood ? "★" : ""}
            </div>
          );
        })}
      </div>

      {status === "gameover" && (
        <p style={{ margin: "0 0 0.65rem", textAlign: "center", fontSize: "0.9rem", fontWeight: 700, color: "#d9ad45" }}>
          গেম ওভার! আপনার স্কোর: {score}
        </p>
      )}
      {status === "paused" && (
        <p style={{ margin: "0 0 0.65rem", textAlign: "center", fontSize: "0.85rem", fontWeight: 600, color: "#f8f5ee" }}>
          গেম বিরতিতে আছে
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
        {status === "idle" || status === "gameover" ? (
          <button type="button" onClick={startOrRestart} style={{ cursor: "pointer", border: "none", borderRadius: "9999px", padding: "0.45rem 1.2rem", fontSize: "0.88rem", fontWeight: 700, background: "#d9ad45", color: "#06452f" }}>
            {status === "gameover" ? "আবার খেলুন" : "শুরু করুন"}
          </button>
        ) : (
          <>
            <button type="button" onClick={togglePause} style={{ cursor: "pointer", border: "1px solid #d9ad45", borderRadius: "9999px", padding: "0.45rem 1rem", fontSize: "0.85rem", fontWeight: 600, background: "transparent", color: "#f8f5ee" }}>
              {status === "paused" ? "চালু করুন" : "পজ"}
            </button>
            <button type="button" onClick={startOrRestart} style={{ cursor: "pointer", border: "none", borderRadius: "9999px", padding: "0.45rem 1rem", fontSize: "0.85rem", fontWeight: 700, background: "#d9ad45", color: "#06452f" }}>
              রিস্টার্ট
            </button>
          </>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 52px)", gap: "0.4rem", justifyContent: "center" }}>
        <div />
        <button type="button" aria-label="উপরে" onClick={() => changeDirection("UP")} style={{ cursor: "pointer", height: "42px", borderRadius: "8px", border: "1px solid #0b6844", background: "#0b6844", color: "#f8f5ee", fontSize: "1.1rem", fontWeight: 700 }}>↑</button>
        <div />
        <button type="button" aria-label="বামে" onClick={() => changeDirection("LEFT")} style={{ cursor: "pointer", height: "42px", borderRadius: "8px", border: "1px solid #0b6844", background: "#0b6844", color: "#f8f5ee", fontSize: "1.1rem", fontWeight: 700 }}>←</button>
        <button type="button" aria-label="নিচে" onClick={() => changeDirection("DOWN")} style={{ cursor: "pointer", height: "42px", borderRadius: "8px", border: "1px solid #0b6844", background: "#0b6844", color: "#f8f5ee", fontSize: "1.1rem", fontWeight: 700 }}>↓</button>
        <button type="button" aria-label="ডানে" onClick={() => changeDirection("RIGHT")} style={{ cursor: "pointer", height: "42px", borderRadius: "8px", border: "1px solid #0b6844", background: "#0b6844", color: "#f8f5ee", fontSize: "1.1rem", fontWeight: 700 }}>→</button>
      </div>
    </div>
  );
}
