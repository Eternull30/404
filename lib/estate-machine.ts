// lib/estate-machine.ts
// Typed state machine for THE UNCLAIMED ESTATE

export type SceneId =
  | 'DARK_ROOM'
  | 'BURNOUT'
  | 'KEEPER_CHOICE'
  | 'WATCHER';

export type KeeperChoice = 'MERCY' | 'DEFIANCE' | null;

export interface EstateState {
  scene: SceneId;
  bulbCharge: number; // 0-100, increments of 10
  keeperChoice: KeeperChoice;
  watcherAnomalyIndex: number; // which portrait is the anomaly (0-3)
  watcherAttempts: number;
  feedback: string;
  feedbackType: 'info' | 'error' | 'success';
}

export type EstateAction =
  | { type: 'TAP_BULB' }
  | { type: 'RESET_BULB' }
  | { type: 'RESTORE_LIGHT' }
  | { type: 'BURNOUT_COMPLETE' }
  | { type: 'CHOOSE_MERCY' }
  | { type: 'CHOOSE_DEFIANCE' }
  | { type: 'RESET' };

export function createInitialState(): EstateState {
  return {
    scene: 'DARK_ROOM',
    bulbCharge: 0,
    keeperChoice: null,
    watcherAnomalyIndex: Math.floor(Math.random() * 4),
    watcherAttempts: 0,
    feedback: '',
    feedbackType: 'info',
  };
}

export function estateReducer(state: EstateState, action: EstateAction): EstateState {
  switch (action.type) {
    case 'TAP_BULB': {
      if (state.scene !== 'DARK_ROOM') return state;
      const next = Math.min(state.bulbCharge + 10, 100);
      if (next >= 100) {
        return {
          ...state,
          bulbCharge: 100,
          scene: 'BURNOUT',
          feedback: '',
          feedbackType: 'info',
        };
      }
      return { ...state, bulbCharge: next };
    }

    case 'RESET_BULB': {
      if (state.scene !== 'DARK_ROOM') return state;
      return { ...state, bulbCharge: 0 };
    }

    case 'RESTORE_LIGHT': {
      if (state.scene !== 'DARK_ROOM') return state;
      return {
        ...state,
        bulbCharge: 100,
        scene: 'BURNOUT',
        feedback: '',
        feedbackType: 'info',
      };
    }

    case 'BURNOUT_COMPLETE': {
      if (state.scene !== 'BURNOUT') return state;
      return { ...state, scene: 'KEEPER_CHOICE' };
    }

    case 'CHOOSE_MERCY': {
      if (state.scene !== 'KEEPER_CHOICE') return state;
      return { ...state, keeperChoice: 'MERCY' };
    }

    case 'CHOOSE_DEFIANCE': {
      if (state.scene !== 'KEEPER_CHOICE') return state;
      return { ...state, keeperChoice: 'DEFIANCE', scene: 'WATCHER' };
    }

    case 'RESET': {
      return createInitialState();
    }

    default:
      return state;
  }
}
