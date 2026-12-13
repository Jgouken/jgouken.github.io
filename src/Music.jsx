import { useEffect, useRef, useState } from 'react'
import './Music.css'
import { getAudioURL, getImageUrl } from './assetUrls.js'

const backgroundGradient = `linear-gradient(180deg, rgba(12,14,30,0), rgba(12,14,30,0), rgba(12,14,30,1))`
const foregroundGradient = `linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75))`

const musicTracks = [
    {
        title: 'Splintered',
        artist: 'Jgouken',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: getAudioURL('splintered.mp3'),
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
    {
        title: 'TBG Future',
        artist: 'JgoDev',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: getAudioURL('TBG Future.mp3'),
        bg: `${backgroundGradient}, url("${getImageUrl('JgoDevBanner.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('JgoDevLogo.png')}")`
    },
    {
        title: 'TBG OST',
        artist: 'JgoDev',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: getAudioURL('TBG OST.mp3'),
        bg: `${backgroundGradient}, url("${getImageUrl('JgoDevBanner.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('JgoDevLogo.png')}")`
    },
    {
        title: 'Triage Reborn',
        artist: 'JgoDev',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: getAudioURL('Triage Reborn.mp3'),
        bg: `${backgroundGradient}, url("${getImageUrl('JgoDevBanner.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('JgoDevLogo.png')}")`
    },
    {
        title: 'Wii Sports Announcer Remix',
        artist: 'Jgmp3',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: getAudioURL('WiiSports.mp3'),
        bg: `${backgroundGradient}, url("${getImageUrl('jgmp3bg.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgmp3.png')}")`
    },
]

function formatTime(value) {
    if (!Number.isFinite(value)) return '0:00'
    const minutes = Math.floor(value / 60)
    const seconds = Math.floor(value % 60).toString().padStart(2, '0')
    return `${minutes}:${seconds}`
}

export default function Music() {
    const audioRef = useRef(null)
    const canvasRef = useRef(null)
    const audioContextRef = useRef(null)
    const analyserRef = useRef(null)
    const isUserSeekingRef = useRef(false)
    const wasPlayingDuringSeekRef = useRef(false)
    const shouldAutoPlayRef = useRef(false)
    const playRequestRef = useRef(0)

    const [currentIndex, setCurrentIndex] = useState(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [seekValue, setSeekValue] = useState(0)
    const [playbackError, setPlaybackError] = useState('')

    const track = musicTracks[currentIndex]

    const syncPlaybackState = (audio = audioRef.current) => {
        if (!audio) return
        setIsPlaying(!audio.paused && !audio.ended)
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return undefined

        const context = canvas.getContext('2d')
        if (!context) return undefined

        let animationFrame
        let timeArray = new Uint8Array(0)
        let easedArray = new Float32Array(0)
        let hasWaveformData = false
        let previousFrameTime = performance.now()
        const resizeCanvas = () => {
            const ratio = window.devicePixelRatio || 1
            canvas.width = canvas.clientWidth * ratio
            canvas.height = canvas.clientHeight * ratio
            context.setTransform(ratio, 0, 0, ratio, 0, 0)
        }

        const draw = () => {
            const frameTime = performance.now()
            const frameDuration = Math.min(frameTime - previousFrameTime, 60)
            previousFrameTime = frameTime
            const easing = 1 - Math.exp(-frameDuration / 70)
            const width = canvas.clientWidth
            const height = canvas.clientHeight
            context.clearRect(0, 0, width, height)

            const analyser = analyserRef.current
            if (analyser) {
                if (timeArray.length !== analyser.fftSize) {
                    timeArray = new Uint8Array(analyser.fftSize)
                    easedArray = new Float32Array(analyser.fftSize)
                    hasWaveformData = false
                }
                analyser.getByteTimeDomainData(timeArray)
                for (let index = 0; index < timeArray.length; index += 1) {
                    const sample = timeArray[index]
                    easedArray[index] = hasWaveformData
                        ? easedArray[index] + (sample - easedArray[index]) * easing
                        : sample
                }
                hasWaveformData = true

                context.lineWidth = 2
                context.lineJoin = 'round'
                context.lineCap = 'round'
                context.strokeStyle = 'rgba(255,150,80,0.75)'
                context.beginPath()
                const slice = width / timeArray.length

                const getY = (index) =>
                    height * 0.85 + (easedArray[index] / 255 - 0.5) * height * 0.65

                context.moveTo(0, getY(0))

                for (let index = 1; index < timeArray.length - 1; index += 1) {
                    const x = index * slice
                    const nextX = (index + 1) * slice

                    context.quadraticCurveTo(
                        x,
                        getY(index),
                        (x + nextX) / 2,
                        (getY(index) + getY(index + 1)) / 2,
                    )
                }

                context.lineTo(width, getY(timeArray.length - 1))
                context.stroke()
            }

            animationFrame = requestAnimationFrame(draw)
        }

        resizeCanvas()
        window.addEventListener('resize', resizeCanvas)
        draw()

        return () => {
            window.removeEventListener('resize', resizeCanvas)
            cancelAnimationFrame(animationFrame)
        }
    }, [])

    useEffect(() => () => {
        if (audioContextRef.current) {
            audioContextRef.current.close()
            audioContextRef.current = null
        }
    }, [])

    const ensureAudioContext = () => {
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
        if (!AudioContextConstructor) {
            throw new Error('Web Audio is not supported by this browser.')
        }

        if (!audioContextRef.current) {
            const audio = audioRef.current
            if (!audio) return null

            const audioContext = new AudioContextConstructor()
            const source = audioContext.createMediaElementSource(audio)
            const analyser = audioContext.createAnalyser()
            analyser.fftSize = 1024
            source.connect(analyser)
            analyser.connect(audioContext.destination)
            audioContextRef.current = audioContext
            analyserRef.current = analyser
        }

        return audioContextRef.current
    }

    const playCurrentAudio = async () => {
        const audio = audioRef.current
        if (!audio) return

        const requestId = ++playRequestRef.current
        try {
            const audioContext = ensureAudioContext()
            if (!audioContext) return
            if (audioContext.state === 'suspended') {
                await audioContext.resume()
            }
            if (requestId !== playRequestRef.current) return

            await audio.play()
            if (requestId === playRequestRef.current) {
                setPlaybackError('')
                syncPlaybackState(audio)
            }
        } catch (error) {
            if (requestId !== playRequestRef.current || error?.name === 'AbortError') return
            setPlaybackError('Unable to play this track.')
            syncPlaybackState(audio)
        }
    }

    const selectTrack = (songIndex, autoPlay = true) => {
        if (songIndex === currentIndex) {
            if (autoPlay && !shouldAutoPlayRef.current) void playCurrentAudio()
            return
        }

        const audio = audioRef.current

        playRequestRef.current += 1
        shouldAutoPlayRef.current = autoPlay
        audio?.pause()
        setCurrentIndex(songIndex)
        setIsPlaying(false)
        setCurrentTime(0)
        setDuration(0)
        setSeekValue(0)
        setPlaybackError('')
    }

    const playIndex = (songIndex) => selectTrack(songIndex, true)

    const changeTrack = (offset, autoPlay = !audioRef.current?.paused) => {
        const nextIndex = (currentIndex + offset + musicTracks.length) % musicTracks.length
        selectTrack(nextIndex, autoPlay)
    }

    const togglePlay = () => {
        const audio = audioRef.current
        if (!audio) return

        if (audio.paused) {
            if (shouldAutoPlayRef.current) return
            shouldAutoPlayRef.current = false
            void playCurrentAudio()
        } else {
            playRequestRef.current += 1
            shouldAutoPlayRef.current = false
            audio.pause()
            syncPlaybackState(audio)
        }
    }

    const handleSeekInput = (event) => {
        const audio = audioRef.current
        if (!audio) return

        if (!isUserSeekingRef.current) {
            wasPlayingDuringSeekRef.current = !audio.paused
            isUserSeekingRef.current = true
            if (!audio.paused) {
                audio.pause()
                syncPlaybackState(audio)
            }
        }

        setSeekValue(Number(event.target.value))
    }

    const handleSeekChange = (event) => {
        const audio = audioRef.current
        if (!audio || !duration) return

        const nextTime = (Number(event.target.value) / 100) * duration
        audio.currentTime = nextTime
        setCurrentTime(nextTime)
        isUserSeekingRef.current = false

        if (wasPlayingDuringSeekRef.current) {
            shouldAutoPlayRef.current = false
            void playCurrentAudio()
        }
        wasPlayingDuringSeekRef.current = false
    }

    return (
        <>
            <div
                className="music-portfolio"
                id="music"
                style={{ backgroundImage: track.bg }}
            >
                <div className="portfolio-overlay">
                    <div
                        className="description"
                        style={{ fontSize: '1.5rem', fontWeight: 'bold', textAlign: 'center', marginBottom: 0 }}
                    >
                        How about a little music?
                    </div>
                    <div className="split-section">
                        <div>
                            <div className="media-select" role="listbox" aria-label="Choose a song">
                                {musicTracks.map((song, index) => (
                                    <div
                                        className="music-option"
                                        key={song.src}
                                        style={{ backgroundImage: song.fg }}
                                        onClick={() => playIndex(index)}
                                    >
                                        {song.title}
                                        <br />
                                        <p className="track-badge">{song.artist}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="portfolio-carousel">
                                <div className="carousel-card" style={{ backgroundImage: track.fg }}>
                                    <canvas ref={canvasRef} id="oscilloscopeCanvas" className="oscilloscope"></canvas>
                                    <h3 id="trackTitle">{track.title}</h3>
                                    <p className="track-badge">{track.artist}</p>
                                    <p id="trackDesc">{track.desc}</p>
                                </div>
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
                                            backgroundImage: `linear-gradient(90deg, rgb(255, 51, 0), rgb(255, 136, 0) ${seekValue}%, rgba(255,255,255,0.15) ${seekValue}%, rgba(255,255,255,0.15) 100%)`,
                                        }}
                                    />
                                    <div className="player-time" id="playerTime">
                                        {formatTime(currentTime)} / {formatTime(duration)}
                                    </div>
                                </div>
                                {playbackError && <p role="status">{playbackError}</p>}
                            </div>
                        </div>
                        <div><div className="text-content">
                            <h1>Hi, I'm Jgouken!</h1>
                            <p>I'm an undergraduate Software Engineering B.S. major graduating <span style={{ color: '#00c3ff', fontWeight: 'bold' }}>
                                May 2030
                            </span>.</p>
                            <ul>
                                <li>
                                    I use <span style={{ color: '#006eff' }}>Visual Studio Code</span>  as my primary IDE.
                                </li>
                                <li>
                                    <span style={{ color: '#ff8c00' }}>Orange</span> is my color of choice. 🧡
                                </li>
                            </ul>

                            I run 3 handles (currently <span style={{ color: '#FF0033' }}>YouTube</span> channels):
                            <ul>
                                <li>
                                    My own, <a style={{ color: '#FF4100' }} href='https://youtube.com/@jgouken' target="_blank">Jgouken</a>, for varied content, projects, levels, and some music.
                                </li>
                                <li>
                                    <a style={{ color: '#E44FFF' }} href='https://youtube.com/@jgmp3' target="_blank">Jgmp3</a>, a more professional outlet for my released music.
                                </li>
                                <li>
                                    <a style={{ color: '#006eff' }} href='https://youtube.com/@jgodev' target="_blank">JgoDev</a>, a devlog channel for my programming projects/games.
                                </li>
                            </ul>
                        </div></div>
                    </div>
                </div>
                <audio
                    ref={audioRef}
                    id="musicPlayer"
                    preload="metadata"
                    src={track.src}
                    onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                    onTimeUpdate={(event) => {
                        const audio = event.currentTarget
                        setCurrentTime(audio.currentTime)
                        if (!isUserSeekingRef.current && audio.duration) {
                            setSeekValue((audio.currentTime / audio.duration) * 100)
                        }
                    }}
                    onCanPlay={(event) => {
                        const audio = event.currentTarget
                        const expectedSource = new URL(track.src, document.baseURI).href
                        if (!shouldAutoPlayRef.current || audio.currentSrc !== expectedSource) return

                        shouldAutoPlayRef.current = false
                        void playCurrentAudio()
                    }}
                    onPlay={(event) => syncPlaybackState(event.currentTarget)}
                    onPlaying={(event) => syncPlaybackState(event.currentTarget)}
                    onPause={(event) => syncPlaybackState(event.currentTarget)}
                    onEnded={(event) => {
                        syncPlaybackState(event.currentTarget)
                        changeTrack(1, true)
                    }}
                    onEmptied={(event) => syncPlaybackState(event.currentTarget)}
                    onError={(event) => {
                        syncPlaybackState(event.currentTarget)
                        if (event.currentTarget.error?.code !== 1) {
                            setPlaybackError('Could not load this audio track.')
                        }
                    }}
                />
            </div>
        </>
    )
}
