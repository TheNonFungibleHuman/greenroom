'use client'

import { useEffect } from 'react'

/**
 * Starting setup again puts the setup screens back into setup mode.
 *
 * `gr-onboarded` is what tells /voice and /pillars to wear the workspace rail. It
 * is set the first time the week opens, which is right — but going through "Redo
 * setup" is the same journey as the first run, and without this the second run shows
 * workspace chrome and a "Done" button on a screen that is asking a first-run
 * question.
 */
export default function ResetSetup() {
  useEffect(() => {
    try {
      localStorage.removeItem('gr-onboarded')
    } catch {
      /* storage may be blocked; the screens simply keep the workspace chrome */
    }
  }, [])

  return null
}
