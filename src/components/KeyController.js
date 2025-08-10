export { KeyController };

class KeyController {
  constructor() {
    this.enabled = true;

    this.key_right = false;
    this.key_down = false;
    this.key_left = false;
    this.key_up = false;

    this.key_shift = false;

    this.key_plus = false;
    this.key_minus = false;

    this.key_f = false;
    this.key_r = false;
    this.key_pressed_f = false;
    this.key_pressed_r = false;
    this.key_pressed_right_bracket = false;
    this.key_pressed_left_bracket = false;
    this.key_pressed_p = false;
    this.key_pressed_space = false;
    this.key_pressed_1 = false;
    this.key_pressed_2 = false;
    this.key_pressed_3 = false;

    var self = this;

    document.addEventListener(
      "keydown",
      function (event) {
        self.on_key_down(event);
      },
      false
    );
    document.addEventListener(
      "keyup",
      function (event) {
        self.on_key_up(event);
      },
      false
    );
  }

  update() {
    this.key_pressed_f = false;
    this.key_pressed_r = false;
    this.key_pressed_right_bracket = false;
    this.key_pressed_left_bracket = false;
    this.key_pressed_p = false;
    this.key_pressed_space = false;
    this.key_pressed_1 = false;
    this.key_pressed_2 = false;
    this.key_pressed_3 = false;
  }

  on_key_down(event) {
    if (this.enabled) {
      switch (event.code) {
        case "Digit1": //1
          this.key_pressed_1 = true;
          break;
        case "Digit2": //2
          this.key_pressed_2 = true;
          break;
        case "Digit3": //3
          this.key_pressed_3 = true;
          break;
        case "KeyD": //d
          this.key_right = true;
          break;
        case "KeyS": //s
          this.key_down = true;
          break;
        case "KeyA": //a
          this.key_left = true;
          break;
        case "KeyW": //w
          this.key_up = true;
          break;
        case "ShiftLeft": //shift
          this.key_shift = true;
          break;
        case "Equal": //plus
          this.key_plus = true;
          break;
        case "Minus": //minus
          this.key_minus = true;
          break;
        case "NumpadAdd": //plus
          this.key_plus = true;
          break;
        case "NumpadSubtract": //minus
          this.key_minus = true;
        case "BracketLeft": //left bracket
          this.key_pressed_left_bracket = true;
          break;
        case "BracketRight": //right bracket
          this.key_pressed_right_bracket = true;
          break;
        case "KeyP": //p
          this.key_pressed_p = true;
          break;
        case "Space": //space
          this.key_pressed_space = true;
          break;
        case "KeyF": //f
          this.key_f = true;
          this.key_pressed_f = true;
          break;
        case "KeyR": //r
          this.key_r = true;
          this.key_pressed_r = true;
          break;
      }
    }
  }

  on_key_up(event) {
    if (this.enabled) {
      switch (event.code) {
        case "KeyD": //d
          this.key_right = false;
          break;
        case "KeyS": //s
          this.key_down = false;
          break;
        case "KeyA": //a
          this.key_left = false;
          break;
        case "KeyW": //w
          this.key_up = false;
          break;
        case "ShiftLeft": //shift
          this.key_shift = false;
          break;
        case "Equal": //plus
          this.key_plus = false;
          break;
        case "Minus": //minus
          this.key_minus = false;
          break;
        case "NumpadAdd": //plus
          this.key_plus = false;
          break;
        case "NumpadSubtract": //minus
          this.key_minus = false;
        case "KeyF": //f
          this.key_f = false;
          break;
        case "KeyR": //r
          this.key_r = false;
          break;
      }
    }
  }
}
