'use client'

import { useEffect, useState } from 'react'

export default function KitCheck({ item, className }) {
  const [checked, setChecked] = useState(false)
  const key = `fariela-kit:${item}`
  useEffect(() => {
    try {
      setChecked(sessionStorage.getItem(key) === '1')
    } catch {}
  }, [key])
  function toggle(event) {
    const value = event.target.checked
    setChecked(value)
    try {
      if (value) sessionStorage.setItem(key, '1')
      else sessionStorage.removeItem(key)
    } catch {}
  }
  return <input type="checkbox" className={className} checked={checked} onChange={toggle} />
}
