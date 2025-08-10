import { AudioLoader, Audio } from "three";

class Radio {
  constructor(params) {
    this.audioListener = params.audioListener;
    this.controller = params.controller;

    this.volume = 0.5;
    this.mute = document.getElementById("mute")
    this.musicController = document.getElementById("music-controller")
    this.musicController.addEventListener("click", () => this.pauseAndPlay(), false)

    this.audioLoader = new AudioLoader();
    this.trackIndex = 0;

    this.tracks = [
      {
        path: "assets/music/equilibrium-brock-hewitt-stories-in-sound-main-version-18186-04-13.mp3",
        audio: null,
      },
    ];

    this.play();
  }

  pauseAndPlay(){
    const currentTrack = this.tracks[this.trackIndex];
    if (currentTrack.audio.isPlaying) {
      currentTrack.audio.pause();
      this.mute.style = "display:block"
    } else {
      currentTrack.audio.play();

      this.mute.style = "display:none"
    }
  }

  update() {
    // pause
    if (this.controller.key_pressed_p) {
      this.pauseAndPlay()
    }
    
  }

  play() {
    const self = this;

    const currentTrack = this.tracks[this.trackIndex];

    // load
    if (currentTrack.audio == null) {
      currentTrack.audio = new Audio(this.audioListener);
      this.audioLoader.load(currentTrack.path, (buffer) => {
        currentTrack.audio.setBuffer(buffer);
        currentTrack.audio.setVolume(this.volume);
        // currentTrack.audio.onEnded = this.playNext();
        currentTrack.audio.onEnded = () => {
          this.playNext();
        };
        currentTrack.audio.play();
      });
    } else {
      currentTrack.audio.play();
    }
  }

  playNext() {
    this.tracks[this.trackIndex].audio.stop();

    this.trackIndex++;
    if (this.trackIndex == this.tracks.length) {
      this.trackIndex = 0;
    }

    this.play();
  }
}

export { Radio };
