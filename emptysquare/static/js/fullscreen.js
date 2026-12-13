// Makes button toggle fullscreen for root, and keeps the button's label in sync. Where there is no
// element fullscreen API (iPhone Safari), adds pseudoClass to root instead, which must fill the window.
function fullscreenToggle(root, button, pseudoClass) {
  function isFull() {
    return document.fullscreenElement === root || document.webkitFullscreenElement === root ||
      root.classList.contains(pseudoClass);
  }
  function sync() { button.textContent = isFull() ? "exit fullscreen" : "fullscreen"; }
  function toggle() {
    if (isFull()) {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      else { root.classList.remove(pseudoClass); document.body.style.overflow = ""; }
    } else if (root.requestFullscreen) {
      root.requestFullscreen();
    } else if (root.webkitRequestFullscreen) {
      root.webkitRequestFullscreen();
    } else {
      root.classList.add(pseudoClass);
      document.body.style.overflow = "hidden";
    }
    root.focus();
    setTimeout(sync, 0);
  }
  button.addEventListener("click", toggle);
  root.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains(pseudoClass)) toggle();
  });
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
}
