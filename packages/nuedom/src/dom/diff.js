
// Nue • (c) 2025 Tero Piirainen & contributors, MIT Licensed

/*
  Universal DOM diff optimized for simplicity and performance:

  1. No VDOM overhead
     Diffs DOM nodes directly, skipping virtual tree creation

  2. Targeted updates
     Only changes attributes and children that differ

  3. Keyed diffs
     Uses keys to reuse nodes like React, but without component lifecycle baggage

  4. Positional fallback
     Handles non-keyed cases with simple, linear iteration

  5. Minimal Memory
     Brutally simple: just two Array.from() calls, no deep cloning or state tracking

  6. Raw JavaScript
     Low-level control over output (no extra transpilile step)
*/

export function domdiff(prev, next) {
  const parent = prev.parentNode
  if (prev == next) return prev
  if (!prev && next) return parent?.appendChild(next)
  if (!next && prev) return parent?.removeChild(prev)

  if (prev.nodeType == 3 && next.nodeType == 3) {
    prev.textContent = next.textContent
    return prev
  }
  if (prev.nodeType != next.nodeType || prev.tagName != next.tagName) {
    return parent.replaceChild(next, prev)
  }

  // <view> wrappers are opaque component boundaries: keep the mounted view
  // and let the runtime update it after the diff
  if (prev._nueView || next._nueView) {
    updateAttributes(prev, next)

    if (next._nueView) {
      if (!prev._nueView) {
        while (prev.firstChild) prev.removeChild(prev.firstChild)
      }
      prev._nueView = next._nueView
      return prev
    }

    delete prev._nueView
    while (prev.firstChild) prev.removeChild(prev.firstChild)
  }

  updateAttributes(prev, next)
  const kids = Array.from(next.childNodes)
  const elements = kids.filter(kid => kid.nodeType == 1)
  const keyed = elements.length && elements.every(kid => getKey(kid) != null)
  keyed ? diffChildrenByKey(prev, kids) : diffChildren(prev, kids)
  return prev
}

function getKey(node) {
  return node._nueKey ?? node.getAttribute?.('key')
}

function updateAttributes(prev, next) {
  if (next._nueKey !== undefined) prev._nueKey = next._nueKey
  else delete prev._nueKey

  for (let attr of next.attributes) {
    if (prev.getAttribute(attr.name) != attr.value)
      prev.setAttribute(attr.name, attr.value)
  }
  for (let attr of prev.attributes) {
    if (!next.hasAttribute(attr.name))
      prev.removeAttribute(attr.name)
  }
}

function diffChildren(prev, kids) {
  const prevKids = Array.from(prev.childNodes)
  const len = Math.max(prevKids.length, kids.length)
  for (let i = 0; i < len; i++) {
    const prevKid = prevKids[i]
    const kid = kids[i]
    if (!prevKid) prev.appendChild(kid)
    else if (!kid) prev.removeChild(prevKids[i])
    else domdiff(prevKid, kid, prev)
  }
}

function diffChildrenByKey(prev, kids) {
  const prevKids = Array.from(prev.childNodes)
  const keyMap = new Map()
  const seen = new Set()

  for (const kid of prevKids) {
    const key = getKey(kid)
    if (key != null) keyMap.set(key, kid)
  }

  const used = new Set()
  let ref = prev.firstChild

  for (const kid of kids) {
    if (kid.nodeType != 1) {
      if (ref && ref.nodeType == kid.nodeType && ref.textContent == kid.textContent) {
        used.add(ref)
        ref = ref.nextSibling
      } else {
        prev.insertBefore(kid, ref)
      }
      continue
    }

    const key = getKey(kid)

    if (key != null) {
      if (seen.has(key)) console.warn(`[nue] duplicate key: "${key}"`)
      seen.add(key)
    }

    const prevKid = keyMap.get(key)
    let node

    if (prevKid && !used.has(prevKid)) {
      used.add(prevKid)
      const wasRef = prevKid === ref
      node = domdiff(prevKid, kid, prev)

      if (wasRef) {
        ref = node.nextSibling
        continue
      }
    } else {
      node = kid
    }

    if (node !== ref) prev.insertBefore(node, ref)
  }

  // remove nodes that no longer have a matching key
  for (const kid of prevKids) {
    if (!used.has(kid) && kid.parentNode === prev) prev.removeChild(kid)
  }
}