import Phaser from 'phaser';

export type InputAction =
  | 'move_up'
  | 'move_down'
  | 'move_left'
  | 'move_right'
  | 'interact'
  | 'dex'
  | 'pokedex'
  | 'party'
  | 'bag'
  | 'map'
  | 'settings'
  | 'cancel';

type KeyToken = keyof typeof Phaser.Input.Keyboard.KeyCodes;

interface KeyboardBinding {
  action: InputAction;
  keys: KeyToken[];
  preventDefault?: boolean;
}

const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  { action: 'move_up', keys: ['UP', 'W'] },
  { action: 'move_down', keys: ['DOWN', 'S'] },
  { action: 'move_left', keys: ['LEFT', 'A'] },
  { action: 'move_right', keys: ['RIGHT', 'D'] },
  { action: 'interact', keys: ['E', 'SPACE'], preventDefault: true },
  { action: 'dex', keys: ['TAB'], preventDefault: true },
  { action: 'pokedex', keys: ['Q'] },
  { action: 'party', keys: ['P'] },
  { action: 'bag', keys: ['B'] },
  { action: 'map', keys: ['M'] },
  { action: 'cancel', keys: ['ESC'] }
];

const codeFor = (token: KeyToken): number => Phaser.Input.Keyboard.KeyCodes[token];

export type InputActionHandlers = Partial<Record<InputAction, () => void>>;

export class InputActions {
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin;
  private readonly handlers: InputActionHandlers;
  private readonly keys = new Map<InputAction, Phaser.Input.Keyboard.Key[]>();
  private readonly keyCodes = new Set<number>();
  private readonly edgeByCode = new Map<number, KeyboardBinding>();
  private destroyed = false;

  constructor(scene: Phaser.Scene, handlers: InputActionHandlers) {
    if (!scene.input.keyboard) throw new Error('Keyboard input is required');
    this.keyboard = scene.input.keyboard;
    this.handlers = handlers;

    for (const binding of KEYBOARD_BINDINGS) {
      const keys = binding.keys.map((token) => {
        const code = codeFor(token);
        this.keyCodes.add(code);
        this.edgeByCode.set(code, binding);
        return this.keyboard.addKey(code, true, false);
      });
      this.keys.set(binding.action, keys);
    }
    this.keyboard.on('keydown', this.handleKeyDown);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    const binding = this.edgeByCode.get(event.keyCode);
    if (!binding) return;
    if (binding.preventDefault) event.preventDefault();
    this.trigger(binding.action);
  };

  isDown(action: InputAction): boolean {
    return this.keys.get(action)?.some((key) => key.isDown) ?? false;
  }

  trigger(action: InputAction): void {
    if (this.destroyed) return;
    this.handlers[action]?.();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.keyboard.off('keydown', this.handleKeyDown);
    for (const code of this.keyCodes) this.keyboard.removeKey(code);
    this.keys.clear();
    this.keyCodes.clear();
    this.edgeByCode.clear();
  }
}
