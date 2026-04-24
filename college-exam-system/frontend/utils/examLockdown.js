export class ExamLockdown {
  constructor(options = {}) {
    this.onTabSwitch = options.onTabSwitch || (() => {});
    this.onFullscreenExit = options.onFullscreenExit || (() => {});
    this.onCopyPaste = options.onCopyPaste || (() => {});
    this.enabled = false;
    this.tabSwitchCount = 0;
  }

  async enable() {
    if (this.enabled) return;
    
    this.enabled = true;
    this.tabSwitchCount = 0;
    
    try {
      await document.documentElement.requestFullscreen();
    } catch (err) {
      console.warn('Fullscreen not available:', err);
    }
    
    document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    document.addEventListener('fullscreenchange', this.handleFullscreenChange.bind(this));
    document.addEventListener('paste', this.handlePaste.bind(this));
    document.addEventListener('copy', this.handleCopy.bind(this));
    document.addEventListener('cut', this.handleCut.bind(this));
    document.addEventListener('contextmenu', this.handleContextMenu.bind(this));
    
    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';
  }

  disable() {
    if (!this.enabled) return;
    
    this.enabled = false;
    
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    
    document.removeEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange.bind(this));
    document.removeEventListener('paste', this.handlePaste.bind(this));
    document.removeEventListener('copy', this.handleCopy.bind(this));
    document.removeEventListener('cut', this.handleCut.bind(this));
    document.removeEventListener('contextmenu', this.handleContextMenu.bind(this));
    
    document.body.style.userSelect = '';
    document.body.style.webkitUserSelect = '';
  }

  handleVisibilityChange() {
    if (!this.enabled) return;
    
    if (document.hidden) {
      this.tabSwitchCount++;
      this.onTabSwitch(this.tabSwitchCount);
    }
  }

  handleFullscreenChange() {
    if (!this.enabled) return;
    
    if (!document.fullscreenElement) {
      this.onFullscreenExit();
    }
  }

  handlePaste(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this.onCopyPaste('paste');
  }

  handleCopy(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this.onCopyPaste('copy');
  }

  handleCut(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this.onCopyPaste('cut');
  }

  handleContextMenu(e) {
    if (!this.enabled) return;
    e.preventDefault();
  }

  getTabSwitchCount() {
    return this.tabSwitchCount;
  }

  isEnabled() {
    return this.enabled;
  }
}

export function createExamLockdown(options) {
  return new ExamLockdown(options);
}
