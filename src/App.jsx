import { useEffect, useRef, useState } from 'react'
import './App.css'

const musicTracks = [
  {
    title: 'Splintered',
    artist: 'Jgouken',
    desc: 'A textured, lo-fi beat for the opening track.',
    src: '/audio/splintered.mp3',
    bg: 'linear-gradient(180deg, rgba(12,14,30,0.9), rgba(12,14,30,0.45)), url("/images/jam.png")',
  },
]

function getGreeting() {
  const hour = new Date().getHours()
  if (hour >= 0 && hour < 6) return 'GET SOME SLEEP!'
  if (hour < 12) return 'GOOD MORNING!'
  if (hour < 18) return 'GOOD AFTERNOON!'
  return 'GOOD EVENING!'
}

function formatTime(value) {
  if (!Number.isFinite(value)) return '0:00'
  const minutes = Math.floor(value / 60)
  const seconds = Math.floor(value % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

function App() {
  const audioRef = useRef(null)
  const canvasRef = useRef(null)
  const tapScreenRef = useRef(null)
  const audioContextRef = useRef(null)
  const arrowIndexRef = useRef(1)
  const animationCleanupRef = useRef([])

  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [seekValue, setSeekValue] = useState(0)
  const [wasPlayingDuringSeek, setWasPlayingDuringSeek] = useState(false)

  const track = musicTracks[currentIndex]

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

  useEffect(() => () => {
    animationCleanupRef.current.forEach((animation) => cancelAnimationFrame(animation))
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const audio = audioRef.current
    if (!canvas || !audio) return

    let animationFrame
    let analyser
    let timeArray
    let dataArray

    const resizeCanvas = () => {
      const ratio = window.devicePixelRatio || 1
      canvas.width = canvas.clientWidth * ratio
      canvas.height = canvas.clientHeight * ratio
    }

    const draw = () => {
      const canvasContext = canvas.getContext('2d')
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      canvasContext.clearRect(0, 0, width, height)

      if (analyser) {
        analyser.getByteTimeDomainData(timeArray)
        canvasContext.lineWidth = 2
        canvasContext.strokeStyle = 'rgba(255,150,80,0.75)'
        canvasContext.beginPath()
        const slice = width / timeArray.length
        for (let index = 0; index < timeArray.length; index += 1) {
          const x = index * slice
          const y = height * 0.5 + (timeArray[index] / 255 - 0.5) * height * 0.65
          if (index === 0) canvasContext.moveTo(x, y)
          else canvasContext.lineTo(x, y)
        }
        canvasContext.stroke()
      }

      animationFrame = requestAnimationFrame(draw)
    }

    const setupVisualizer = () => {
      if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || window.webkitAudioContext
        if (!AudioContext) return
        const audioContext = new AudioContext()
        const source = audioContext.createMediaElementSource(audio)
        analyser = audioContext.createAnalyser()
        analyser.fftSize = 2048
        source.connect(analyser)
        analyser.connect(audioContext.destination)
        timeArray = new Uint8Array(analyser.fftSize)
        dataArray = new Uint8Array(analyser.frequencyBinCount)
        audioContextRef.current = audioContext
      } else {
        analyser = audioContextRef.current.createAnalyser()
        analyser.fftSize = 2048
        timeArray = new Uint8Array(analyser.fftSize)
        dataArray = new Uint8Array(analyser.frequencyBinCount)
      }
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    draw()

    const exposeSetup = () => setupVisualizer()
    canvasRef.current.setupVisualizer = exposeSetup

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      cancelAnimationFrame(animationFrame)
      if (audioContextRef.current) {
        audioContextRef.current.close()
        audioContextRef.current = null
      }
    }
  }, [])

  const changeTrack = (offset, autoPlay = false) => {
    const nextIndex = (currentIndex + offset + musicTracks.length) % musicTracks.length
    setCurrentIndex(nextIndex)
    setCurrentTime(0)
    setDuration(0)
    setSeekValue(0)
    setIsPlaying(false)

    const audio = audioRef.current
    if (audio) {
      audio.load()
      if (autoPlay) {
        audio.play().catch(() => { })
      }
    }
  }

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return

    if (canvasRef.current?.setupVisualizer) {
      canvasRef.current.setupVisualizer()
    }
    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume().catch(() => { })
    }

    if (audio.paused) {
      audio.play().catch(() => { })
    } else {
      audio.pause()
    }
  }

  const handleSeekInput = (event) => {
    const audio = audioRef.current
    if (!audio) return
    if (!wasPlayingDuringSeek) setWasPlayingDuringSeek(!audio.paused)
    if (!audio.paused) audio.pause()
    setSeekValue(Number(event.target.value))
  }

  const handleSeekChange = (event) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    const nextTime = (Number(event.target.value) / 100) * duration
    audio.currentTime = nextTime
    setCurrentTime(nextTime)
    if (wasPlayingDuringSeek) audio.play().catch(() => { })
    setWasPlayingDuringSeek(false)
  }

  return (
    <div>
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

        <div
          className="music-portfolio"
          id="musicPortfolio"
          style={{ backgroundImage: track.bg }}
        >
          <canvas ref={canvasRef} id="oscilloscopeCanvas" className="oscilloscope"></canvas>
          <div className="portfolio-overlay">
            <div
              className="description"
              style={{ fontSize: '1.5rem', fontWeight: 'bold', textAlign: 'center', marginBottom: 0 }}
            >
              How about a little music?
            </div>
            <div className="portfolio-carousel">
              <button
                className="carousel-nav prev"
                id="prevTrack"
                aria-label="Previous track"
                onClick={() => changeTrack(-1, isPlaying)}
              >
                ◄
              </button>
              <div className="carousel-card">
                <div className="track-badge" id="trackBadge">TRACK {currentIndex + 1}</div>
                <h3 id="trackTitle">{track.title}</h3>
                <p id="trackArtist">{track.artist}</p>
                <p id="trackDesc">&quot;{track.desc}&quot;</p>
              </div>
              <button
                className="carousel-nav next"
                id="nextTrack"
                aria-label="Next track"
                onClick={() => changeTrack(1, isPlaying)}
              >
                ►
              </button>
            </div>
            <div className="music-player-container">
              <div className={`music-player-bar${isPlaying ? ' playing' : ''}`} id="musicPlayerBar">
                <button id="playPauseBtn" className="play-pause" onClick={togglePlay}>
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <input
                  id="seekBar"
                  className="seek-bar"
                  type="range"
                  min="0"
                  max="100"
                  value={seekValue}
                  step="0.1"
                  aria-label="Seek track"
                  onInput={handleSeekInput}
                  onChange={handleSeekChange}
                  style={{
                    background: `linear-gradient(90deg, rgb(255, 51, 0), rgb(255, 136, 0) ${seekValue}%, rgba(255,255,255,0.15) ${seekValue}%, rgba(255,255,255,0.15) 100%)`,
                  }}
                />
                <div className="player-time" id="playerTime">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
              </div>
            </div>
          </div>
          <audio
            ref={audioRef}
            id="musicPlayer"
            preload="metadata"
            src={track.src}
            onLoadedMetadata={(event) => {
              setDuration(event.currentTarget.duration)
            }}
            onTimeUpdate={(event) => {
              const audio = event.currentTarget
              setCurrentTime(audio.currentTime)
              if (audio.duration) setSeekValue((audio.currentTime / audio.duration) * 100)
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => changeTrack(1, true)}
          ></audio>
        </div>
      </div>
    </div>
  )
}

export default App
