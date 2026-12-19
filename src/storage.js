const prefix = 'macrolab.v1.'
let available = true

// Keep the current session usable even when storage is blocked or full.
export const storage = {
  read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback
    } catch {
      available = false
      return fallback
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value))
    } catch {
      available = false
    }
  },
  replace(values) {
    const previous = []
    try {
      for (const [key, value] of Object.entries(values)) {
        const name = prefix + key
        previous.push([name, localStorage.getItem(name)])
        if (value === null) localStorage.removeItem(name)
        else localStorage.setItem(name, JSON.stringify(value))
      }
      return true
    } catch {
      available = false
      for (const [name, value] of previous.reverse()) {
        try {
          if (value === null) localStorage.removeItem(name)
          else localStorage.setItem(name, value)
        } catch {}
      }
      return false
    }
  },
  get available() { return available }
}
