import { useEffect, useRef } from 'react'
import './App.css'
import Music from './Music.jsx'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour >= 0 && hour < 6) return 'GET SOME SLEEP!'
  if (hour < 12) return 'GOOD MORNING!'
  if (hour < 18) return 'GOOD AFTERNOON!'
  return 'GOOD EVENING!'
}

function App() {
  const tapScreenRef = useRef(null)

  useEffect(() => {
    let i = 1
    const intervals = []

    const launchArrow = (clickX, clickY, bottomY) => {
      const oldArrowIndex = i > 10 ? i - 10 : i + 10
      const oldArrow = document.getElementById(`arrow${oldArrowIndex}`)

      if (oldArrow) {
        let oldOpacity = 1
        const fadeInterval = window.setInterval(() => {
          oldOpacity -= 0.02
          oldArrow.style.opacity = Math.max(0, oldOpacity)
          if (oldOpacity <= 0) window.clearInterval(fadeInterval)
        }, 10)
        intervals.push(fadeInterval)
      }

      const ground = document.getElementById('groundbg')
      const arrow = document.getElementById(`arrow${i}`)
      if (!ground || !arrow) return

      const startX = clickX + (Math.random() * 100) - (Math.random() * 100)
      const startY = -100
      const throughX = clickX - 80
      const throughY = clickY
      const groundRect = ground.getBoundingClientRect()
      const arrowWidth = arrow.offsetWidth || 0
      const endY = bottomY !== undefined
        ? bottomY
        : groundRect.top + window.scrollY - (arrowWidth / 2.2)

      const dx = throughX - startX
      const dy = throughY - startY
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance === 0) return

      const dirX = dx / distance
      const dirY = dy / distance
      const totalDy = endY - startY
      const totalDx = dirX * totalDy / dirY
      const endX = startX + totalDx

      const speed = Math.random() * 5 + 5
      const totalDistance = Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2)
      const steps = Math.ceil(totalDistance / speed)
      let step = 0

      arrow.style.left = `${startX}px`
      arrow.style.top = `${startY}px`
      arrow.style.opacity = '1'
      arrow.style.width = '10vw'
      arrow.style.zIndex = '1'

      const landInterval = window.setInterval(() => {
        step += 1
        const x = startX + ((endX - startX) * step / steps)
        const y = startY + ((endY - startY) * step / steps)
        const angle = Math.atan2(endY - startY, endX - startX) * (180 / Math.PI)

        arrow.style.left = `${x}px`
        arrow.style.top = `${y}px`
        arrow.style.transform = `rotate(${angle}deg)`

        if (step >= steps) {
          window.clearInterval(landInterval)
          arrow.style.left = `${endX}px`
          arrow.style.top = `${endY}px`
        }
      }, 10)
      intervals.push(landInterval)
      i = i >= 20 ? 1 : i + 1
    }

    const handleClick = (event) => {
      launchArrow(event.clientX, event.clientY)

      const tapScreen = tapScreenRef.current
      if (!tapScreen) return
      tapScreen.style.opacity = '0.5'
      let opacity = 0.5
      const fadeInterval = window.setInterval(() => {
        opacity -= 0.01
        tapScreen.style.opacity = String(Math.max(0, opacity))
        if (opacity <= 0) {
          window.clearInterval(fadeInterval)
          tapScreen.style.display = 'none'
        }
      }, 10)
      intervals.push(fadeInterval)
    }

    const rainInterval = window.setInterval(() => {
      launchArrow(
        Math.random() * window.innerWidth,
        Math.random() * 700,
        window.innerHeight,
      )
      const previousIndex = i === 1 ? 20 : i - 1
      const arrow = document.getElementById(`arrow${previousIndex}`)
      if (arrow) {
        arrow.style.width = '5vw'
        arrow.style.opacity = '0.25'
        arrow.style.zIndex = '0'
      }
    }, 500)

    const nameInterval = window.setInterval(() => {
      const name = document.getElementById('fullName')
      if (name) name.style.opacity = String(Math.max(0, 1 - window.scrollY / (window.innerHeight / 1.75)))
    }, 10)

    intervals.push(rainInterval, nameInterval)
    document.addEventListener('click', handleClick)

    return () => {
      document.removeEventListener('click', handleClick)
      intervals.forEach((interval) => window.clearInterval(interval))
    }
  }, [])

  return (
    <>
      <div className="headerBack" id="playArea">
        <div className="tapScreen" id="tapScreen" ref={tapScreenRef} style={{ opacity: 0.5 }}>
          TAP/CLICK THE SCREEN
        </div>
        <div className="fullName" id="fullName">
          JGOUKEN
          <div
            style={{
              zIndex: 10,
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'max-content',
              textAlign: 'center',
              pointerEvents: 'none',
              fontFamily: 'Pixel-Font',
              color: 'white',
              fontSize: '1.25rem',
              marginTop: '0.5rem',
            }}
          >
            {getGreeting()}
          </div>
        </div>
        {Array.from({ length: 20 }, (_, index) => (
          <img
            className="arrow"
            id={`arrow${index + 1}`}
            src="/images/arrow.png"
            alt=""
            key={index}
          />
        ))}
      </div>

      <div className="groundbg" id="groundbg">
        <div className="groundLine" id="groundLine"></div>
        <div className="groundLine2" id="groundLine2"></div>
      </div>

      <div className="full-width-tabs">
        <div className="tabs-grid">
          <a className="tab" href="#musicPortfolio">Description</a>
          <a className="tab" href="#musicPortfolio">Resume</a>
          <a className="tab" href="#musicPortfolio">Programs</a>
          <a className="tab" href="#musicPortfolio">Music</a>
          <a className="tab" href="#musicPortfolio">Games</a>
        </div>
      </div>

      <div className="fullbody">
        <div className="description">
          <p>Site under construction!</p>
        </div>
        <Music />
      </div>
    </>
  )
}

export default App
