import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { MenuOverlays } from './components/MenuOverlays';
import { MissionBriefModal } from './components/MissionBriefModal';
import { ShopModal } from './components/ShopModal';
import { soundEngine } from './game/audio';
import { getPlayableCharacter, PlayableCharacterId } from './game/characters';
import { buildCityMap } from './game/cityMap';
import { GameEngine, getAmbientDemoCamera } from './game/engine';
import { renderGame } from './game/renderer';
import {
  GameMode,
  GameState,
  HudSnapshot,
  InputState,
  MinimapData,
  MinaMissionDef,
  VEHICLE_SPECS,
  VehicleId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  speedMph: 0,
  hp: 100,
  maxHp: 100,
  nitro: 100,
  cash: 0,
  wantedStars: 0,
  heatProgress: 0,
  bustProgress: 0,
  checkpointIndex: 0,
  totalCheckpoints: 12,
  elapsedSeconds: 0,
  copsWrecked: 0,
  pedsKilled: 0,
  villainsKilled: 0,
  characterId: 'nico',
  characterName: 'Nico Mercer',
  sideCharacterId: 'mina',
  sideCharacterName: 'Mina Vance',
  sideFollowing: false,
  driftScore: 0,
  activeDriftPoints: 0,
  bannerText: null,
  endReason: null,
  maxHeatReached: 0,
  nearSprayShop: false,
  onFoot: false,
  playerHp: 100,
  playerMaxHp: 100,
  ammo: 18,
  turboLevel: 0,
  nearVehiclePrompt: false,
  nearShopName: null,
  nearMissionHub: false,
  activeMinaMission: null,
  currentAreaName: 'Downtown West',
  missionsCompleted: 0,
  radioTransmission: null,
  missionStage: null,
  missionObjective: null,
  stashesCollected: 0,
  totalStashes: 5,
  bossHp: 0,
  bossMaxHp: 240,
  commsMessage: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    handbrake: false,
    nitro: false,
    attack: false,
    punch: false,
    joyX: 0,
    joyY: 0,
    aimWorldX: null,
    aimWorldY: null,
  });

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('SYNDICATE_CONTRACT');
  const [vehicleId, setVehicleId] = useState<VehicleId>('vipera');
  const [characterId, setCharacterId] = useState<PlayableCharacterId>('nico');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [minimap, setMinimap] = useState<MinimapData | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeShopName, setActiveShopName] = useState<string | null>(null);
  const [pendingMission, setPendingMission] = useState<MinaMissionDef | null>(null);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(true);

  const [bestCash, setBestCash] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('liberty_run_best_cash') || '0');
    } catch {
      return 0;
    }
  });

  const [bestBlitzTime, setBestBlitzTime] = useState<number | null>(() => {
    try {
      const val = localStorage.getItem('liberty_run_best_blitz');
      return val ? Number(val) : null;
    } catch {
      return null;
    }
  });

  const setStateSynced = useCallback((next: GameState) => {
    gameStateRef.current = next;
    setGameState(next);
  }, []);

  const clearInputs = useCallback(() => {
    inputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      handbrake: false,
      nitro: false,
      attack: false,
      punch: false,
      joyX: 0,
      joyY: 0,
      aimWorldX: inputRef.current.aimWorldX,
      aimWorldY: inputRef.current.aimWorldY,
    };
  }, []);

  const handleGameFinish = useCallback(
    (reason: 'WRECKED' | 'BUSTED' | 'FINISHED', finalHud: HudSnapshot) => {
      setHud(finalHud);
      clearInputs();

      if (finalHud.cash > 0) {
        setBestCash((prev) => {
          const next = Math.max(prev, finalHud.cash);
          try {
            localStorage.setItem('liberty_run_best_cash', String(next));
          } catch {
            // ignore storage failure
          }
          return next;
        });
      }

      if (reason === 'FINISHED') {
        setBestBlitzTime((prev) => {
          const next = prev === null ? finalHud.elapsedSeconds : Math.min(prev, finalHud.elapsedSeconds);
          try {
            localStorage.setItem('liberty_run_best_blitz', String(next));
          } catch {
            // ignore storage failure
          }
          return next;
        });
        setStateSynced('VICTORY');
      } else {
        setStateSynced('GAME_OVER');
      }
    },
    [clearInputs, setStateSynced]
  );

  const handleOpenShop = useCallback(
    (shopName: string) => {
      clearInputs();
      setActiveShopName(shopName);
      if (engineRef.current) setHud(engineRef.current.getHudSnapshot());
      setStateSynced('SHOP_OPEN');
    },
    [clearInputs, setStateSynced]
  );

  const handleOpenMission = useCallback(
    (mission: MinaMissionDef) => {
      clearInputs();
      setPendingMission(mission);
      if (engineRef.current) setHud(engineRef.current.getHudSnapshot());
      setStateSynced('MISSION_BRIEF');
    },
    [clearInputs, setStateSynced]
  );

  const closeShopOrMission = useCallback(() => {
    engineRef.current?.dismissExternalModalCooldown();
    setActiveShopName(null);
    setPendingMission(null);
    if (engineRef.current) {
      setHud(engineRef.current.getHudSnapshot());
      setMinimap(engineRef.current.getMinimapData());
    }
    soundEngine.startLoop();
    setStateSynced('PLAYING');
  }, [setStateSynced]);

  const handleAcceptMission = useCallback(
    (mission: MinaMissionDef) => {
      engineRef.current?.acceptMinaMission(mission);
      setPendingMission(null);
      if (engineRef.current) {
        setHud(engineRef.current.getHudSnapshot());
        setMinimap(engineRef.current.getMinimapData());
      }
      soundEngine.startLoop();
      setStateSynced('PLAYING');
    },
    [setStateSynced]
  );

  const handleBuyItem = useCallback(
    (itemId: 'respray' | 'ammo' | 'vest' | 'turbo' | 'nitro') => {
      if (!engineRef.current) return { ok: false, message: 'No active session' };
      const res = engineRef.current.buyShopItem(itemId);
      setHud(engineRef.current.getHudSnapshot());
      return res;
    },
    []
  );

  const startNewRun = useCallback(
    (selectedMode: GameMode, selectedVehicle: VehicleId, selectedCharacter: PlayableCharacterId) => {
      clearInputs();
      setActiveShopName(null);
      setPendingMission(null);
      const engine = new GameEngine(
        selectedMode,
        selectedVehicle,
        selectedCharacter,
        handleGameFinish,
        handleOpenShop,
        handleOpenMission
      );
      engineRef.current = engine;
      setHud(engine.getHudSnapshot());
      setMinimap(engine.getMinimapData());
      soundEngine.startLoop();
      setStateSynced('PLAYING');
    },
    [clearInputs, handleGameFinish, handleOpenMission, handleOpenShop, setStateSynced]
  );

  const handlePause = useCallback(() => {
    if (gameStateRef.current === 'PLAYING') {
      clearInputs();
      soundEngine.stopLoop();
      setStateSynced('PAUSED');
    } else if (gameStateRef.current === 'PAUSED') {
      soundEngine.startLoop();
      setStateSynced('PLAYING');
    }
  }, [clearInputs, setStateSynced]);

  const handleReturnToMenu = useCallback(() => {
    clearInputs();
    soundEngine.stopLoop();
    engineRef.current = null;
    setActiveShopName(null);
    setPendingMission(null);
    setStateSynced('TITLE_MENU');
  }, [clearInputs, setStateSynced]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen?.();
        if (req && typeof req.catch === 'function') {
          req.catch(() => {
            // ignore fullscreen rejection in sandboxed environments
          });
        }
      } else {
        const exit = document.exitFullscreen?.();
        if (exit && typeof exit.catch === 'function') {
          exit.catch(() => {
            // ignore exit fullscreen rejection
          });
        }
      }
    } catch {
      // ignore unsupported fullscreen API
    }
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const handleToggleVehicle = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING' || !engineRef.current) return;
    engineRef.current.toggleVehicle();
    setHud(engineRef.current.getHudSnapshot());
  }, []);

  const handleInteract = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING' || !engineRef.current) return;
    engineRef.current.triggerInteract();
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    inputRef.current.joyX = x;
    inputRef.current.joyY = y;
  }, []);

  const handleTouchInput = useCallback((key: keyof InputState, active: boolean) => {
    if (key === 'aimWorldX' || key === 'aimWorldY' || key === 'joyX' || key === 'joyY') return;
    inputRef.current[key] = active;
  }, []);

  const handleZoomIn = useCallback(() => {
    engineRef.current?.adjustZoom(0.15);
  }, []);

  const handleZoomOut = useCallback(() => {
    engineRef.current?.adjustZoom(-0.15);
  }, []);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'Escape' || code === 'KeyP') {
        if (gameStateRef.current === 'SHOP_OPEN' || gameStateRef.current === 'MISSION_BRIEF') {
          e.preventDefault();
          closeShopOrMission();
          return;
        }
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          handlePause();
        }
        return;
      }

      if (gameStateRef.current !== 'PLAYING') return;

      if (code === 'KeyF') {
        e.preventDefault();
        if (!e.repeat) handleToggleVehicle();
      } else if (code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) handleInteract();
      } else if (code === 'KeyQ') {
        e.preventDefault();
        inputRef.current.punch = true;
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        inputRef.current.up = true;
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        inputRef.current.down = true;
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        e.preventDefault();
        inputRef.current.right = true;
      } else if (code === 'Space') {
        e.preventDefault();
        inputRef.current.handbrake = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.nitro = true;
      } else if (code === 'Equal' || code === 'NumpadAdd') {
        e.preventDefault();
        handleZoomIn();
      } else if (code === 'Minus' || code === 'NumpadSubtract') {
        e.preventDefault();
        handleZoomOut();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.up = false;
      else if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.down = false;
      else if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = false;
      else if (code === 'Space') inputRef.current.handbrake = false;
      else if (code === 'KeyQ') inputRef.current.punch = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.nitro = false;
    };

    const onBlur = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [clearInputs, closeShopOrMission, handleInteract, handlePause, handleToggleVehicle, handleZoomIn, handleZoomOut]);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const demoMap = buildCityMap();
    let animId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let minimapSyncAccum = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const state = gameStateRef.current;
      const engine = engineRef.current;

      if (state === 'TITLE_MENU' || !engine) {
        const t = now / 1000;
        const cam = getAmbientDemoCamera(t);
        const spec = VEHICLE_SPECS[vehicleId];
        const charSpec = getPlayableCharacter(characterId);
        renderGame(ctx, w, h, {
          camX: cam.x,
          camY: cam.y,
          zoom: 0.9,
          shakeX: 0,
          shakeY: 0,
          time: t,
          mode,
          map: demoMap,
          player: {
            id: 'demo-player',
            x: cam.x,
            y: cam.y,
            vx: 0,
            vy: 0,
            angle: t * 0.25,
            angularVel: 0,
            length: spec.length,
            width: spec.width,
            mass: 1,
            hp: 100,
            maxHp: 100,
            topSpeed: 500,
            accel: 400,
            handling: 3,
            driftFactor: 0.9,
            color: spec.primaryColor,
            stripeColor: spec.stripeColor,
            role: 'player',
          },
          onFoot: {
            active: false,
            x: cam.x,
            y: cam.y,
            vx: 0,
            vy: 0,
            angle: 0,
            hp: charSpec.maxHp,
            maxHp: charSpec.maxHp,
            ammo: charSpec.startAmmo,
            walkCycle: 0,
            fireCooldown: 0,
            muzzleFlashTimer: 0,
            punchTimer: 0,
            turboLevel: charSpec.startTurbo,
            shirtColor: charSpec.shirtColor,
            hairColor: charSpec.hairColor,
            characterName: charSpec.name,
          },
          sideCompanion: {
            id: characterId === 'mina' ? 'nico' : 'mina',
            name: characterId === 'mina' ? 'Nico Mercer' : 'Mina Vance',
            x: demoMap.missionHub.x,
            y: demoMap.missionHub.y,
            angle: Math.PI / 2,
            walkCycle: 0,
            shirtColor: characterId === 'mina' ? '#27272A' : '#4D7C0F',
            hairColor: characterId === 'mina' ? '#0F172A' : '#1E293B',
            following: false,
          },
          pedestrians: [],
          bullets: [],
          cars: [],
          skidmarks: [],
          particles: [],
          floatingEvents: [],
          activeCheckpoint: null,
          missionTarget: null,
          showMissionHub: true,
          bustProgress: 0,
          nitroActive: false,
        });
      } else {
        if (state === 'PLAYING') {
          engine.update(dt, inputRef.current);
          hudSyncAccum += dt;
          minimapSyncAccum += dt;

          if (hudSyncAccum >= 0.05) {
            hudSyncAccum = 0;
            setHud(engine.getHudSnapshot());
          }
          if (minimapSyncAccum >= 0.08) {
            minimapSyncAccum = 0;
            setMinimap(engine.getMinimapData());
          }
        }

        const nitroActive =
          state === 'PLAYING' &&
          !engine.onFoot.active &&
          inputRef.current.nitro &&
          (inputRef.current.up || inputRef.current.joyY < -0.15) &&
          engine.nitro > 1;
        engine.render(ctx, w, h, nitroActive);
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      soundEngine.stopLoop();
    };
  }, [characterId, mode, vehicleId]);

  const updateAimFromPointer = (clientX: number, clientY: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    inputRef.current.aimWorldX = engine.camX + (clientX - window.innerWidth / 2) / engine.zoom;
    inputRef.current.aimWorldY = engine.camY + (clientY - window.innerHeight / 2) / engine.zoom;
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0E1014]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        onMouseMove={(e) => updateAimFromPointer(e.clientX, e.clientY)}
        onMouseDown={(e) => {
          if (gameStateRef.current !== 'PLAYING') return;
          updateAimFromPointer(e.clientX, e.clientY);
          if (e.button === 0) inputRef.current.attack = true;
        }}
        onMouseUp={() => {
          inputRef.current.attack = false;
        }}
        onMouseLeave={() => {
          inputRef.current.attack = false;
        }}
        onWheel={(e) => {
          if (gameStateRef.current !== 'PLAYING' || !engineRef.current) return;
          engineRef.current.adjustZoom(e.deltaY < 0 ? 0.12 : -0.12);
        }}
      />

      {gameState !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          mode={mode}
          minimap={minimap}
          muted={muted}
          isFullscreen={isFullscreen}
          showTouchControls={showTouchControls}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onPause={handlePause}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onToggleVehicle={handleToggleVehicle}
          onInteract={handleInteract}
          onJoystickMove={handleJoystickMove}
          onTouchInput={handleTouchInput}
        />
      )}

      {gameState === 'SHOP_OPEN' && activeShopName && (
        <ShopModal
          shopName={activeShopName}
          cash={hud.cash}
          ammo={hud.ammo}
          playerHp={hud.playerHp}
          playerMaxHp={hud.playerMaxHp}
          turboLevel={hud.turboLevel}
          characterName={hud.characterName}
          sideCharacterId={hud.sideCharacterId}
          onBuy={handleBuyItem}
          onClose={closeShopOrMission}
        />
      )}

      {gameState === 'MISSION_BRIEF' && pendingMission && (
        <MissionBriefModal
          mission={pendingMission}
          missionsCompleted={hud.missionsCompleted}
          characterId={characterId}
          sideCharacterId={hud.sideCharacterId}
          onAccept={handleAcceptMission}
          onDecline={closeShopOrMission}
        />
      )}

      <MenuOverlays
        gameState={gameState}
        mode={mode}
        vehicleId={vehicleId}
        characterId={characterId}
        bestCash={bestCash}
        bestBlitzTime={bestBlitzTime}
        lastHud={hud}
        isFullscreen={isFullscreen}
        onSelectMode={setMode}
        onSelectVehicle={setVehicleId}
        onSelectCharacter={setCharacterId}
        onToggleFullscreen={handleToggleFullscreen}
        onStartGame={() => startNewRun(mode, vehicleId, characterId)}
        onResumeGame={handlePause}
        onRestartGame={() => startNewRun(mode, vehicleId, characterId)}
        onReturnToMenu={handleReturnToMenu}
      />
    </main>
  );
}
