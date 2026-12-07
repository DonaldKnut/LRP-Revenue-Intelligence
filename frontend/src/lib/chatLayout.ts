const CHAT_KEY = 'lrp.chat.sidebars'
const WORKSPACE_KEY = 'lrp.workspace.sidebar'

export type SidebarDockState = {
  leftCollapsed: boolean
  rightCollapsed: boolean
}

function isNarrow(max = 1100) {
  return typeof window !== 'undefined' && window.innerWidth <= max
}

export function defaultSidebarState(): SidebarDockState {
  const mobile = isNarrow()
  return {
    leftCollapsed: mobile,
    rightCollapsed: mobile,
  }
}

export function loadSidebarState(): SidebarDockState {
  try {
    const raw = localStorage.getItem(CHAT_KEY)
    if (!raw) return defaultSidebarState()
    const parsed = JSON.parse(raw) as Partial<SidebarDockState>
    return {
      leftCollapsed: Boolean(parsed.leftCollapsed),
      rightCollapsed: Boolean(parsed.rightCollapsed),
    }
  } catch {
    return defaultSidebarState()
  }
}

export function saveSidebarState(state: SidebarDockState) {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(state))
  } catch {
    /* ignore quota / private mode */
  }
}

export function loadWorkspaceSidebarCollapsed(): boolean {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY)
    if (raw == null) return isNarrow(960)
    return raw === '1'
  } catch {
    return isNarrow(960)
  }
}

export function saveWorkspaceSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(WORKSPACE_KEY, collapsed ? '1' : '0')
  } catch {
    /* ignore */
  }
}
