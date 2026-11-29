"use client"

import { useEffect } from "react"

const STATION_THRESHOLDS = [0.04, 0.5, 0.92]

export function HomeMotion() {
  useEffect(() => {
    const root = document.documentElement
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const isReduced = () => motionQuery.matches

    root.dataset.motionReady = "true"

    const revealTargets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-motion-reveal]"),
    )
    const continuousTargets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-motion-continuous]"),
    )
    const tapeWrap = document.querySelector<HTMLElement>("[data-motion-tape-wrap]")
    const orderSection = document.querySelector<HTMLElement>("[data-motion-order]")
    const orderStations = orderSection
      ? Array.from(orderSection.querySelectorAll<HTMLElement>("[data-motion-station]"))
      : []

    const revealAllImmediately = () => {
      revealTargets.forEach((el) => {
        el.dataset.motionIn = "true"
      })
      continuousTargets.forEach((el) => {
        el.dataset.motionIn = "false"
      })
      if (orderSection) {
        orderSection.style.setProperty("--order-progress", "1")
        orderStations.forEach((station) => {
          station.dataset.stationLit = "true"
        })
      }
      if (tapeWrap) {
        tapeWrap.style.setProperty("--tape-shift", "0")
      }
    }

    let revealObserver: IntersectionObserver | null = null
    let continuousObserver: IntersectionObserver | null = null

    const setupObservers = () => {
      revealObserver?.disconnect()
      continuousObserver?.disconnect()

      if (isReduced() || typeof IntersectionObserver === "undefined") {
        revealAllImmediately()
        return
      }

      revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            const el = entry.target as HTMLElement
            el.dataset.motionIn = "true"
            revealObserver?.unobserve(el)
          }
        },
        { threshold: 0.22, rootMargin: "0px 0px -32px 0px" },
      )

      for (const el of revealTargets) {
        if (el.dataset.motionIn === "true") continue
        revealObserver.observe(el)
      }

      continuousObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement
            el.dataset.motionIn = entry.isIntersecting ? "true" : "false"
          }
        },
        { threshold: 0.08 },
      )

      for (const el of continuousTargets) {
        continuousObserver.observe(el)
      }
    }

    let rafId: number | null = null

    const updateScrollLinked = () => {
      rafId = null

      if (isReduced()) {
        if (tapeWrap) tapeWrap.style.setProperty("--tape-shift", "0")
        if (orderSection) {
          orderSection.style.setProperty("--order-progress", "1")
          orderStations.forEach((station) => {
            station.dataset.stationLit = "true"
          })
        }
        return
      }

      if (tapeWrap) {
        const shift = (window.scrollY * 0.45) % 28.28427
        tapeWrap.style.setProperty("--tape-shift", shift.toFixed(2))
      }

      if (orderSection) {
        const rect = orderSection.getBoundingClientRect()
        const viewportH = window.innerHeight || 800
        const raw = (viewportH * 0.78 - rect.top) / Math.max(240, rect.height * 0.62)
        const progress = Math.min(1, Math.max(0, raw))
        orderSection.style.setProperty("--order-progress", progress.toFixed(3))

        orderStations.forEach((station, idx) => {
          const threshold = STATION_THRESHOLDS[idx] ?? 0.9
          station.dataset.stationLit = progress >= threshold ? "true" : "false"
        })
      }
    }

    const scheduleScrollUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollLinked)
      }
    }

    const handleVisibilityChange = () => {
      root.dataset.motionPaused = document.hidden ? "true" : "false"
    }

    const handleMotionPreferenceChange = () => {
      setupObservers()
      updateScrollLinked()
    }

    setupObservers()
    updateScrollLinked()
    handleVisibilityChange()

    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true })
    window.addEventListener("resize", scheduleScrollUpdate, { passive: true })
    document.addEventListener("visibilitychange", handleVisibilityChange)
    motionQuery.addEventListener("change", handleMotionPreferenceChange)

    return () => {
      revealObserver?.disconnect()
      continuousObserver?.disconnect()
      window.removeEventListener("scroll", scheduleScrollUpdate)
      window.removeEventListener("resize", scheduleScrollUpdate)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      motionQuery.removeEventListener("change", handleMotionPreferenceChange)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      delete root.dataset.motionReady
      delete root.dataset.motionPaused
    }
  }, [])

  return null
}
