import { useEffect, useRef, useState } from 'react'
import './Games.css'
import { getImageUrl } from './assetUrls.js'

const backgroundGradient = `linear-gradient(180deg, rgba(12,14,30,0), rgba(12,14,30,0), rgba(12,14,30,1))`
const foregroundGradient = `linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75))`

const playables = [
    {
        title: 'Text-Based-Game',
        artists: ['JgoDev', 'SavorySam'].join(', '),
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/text-based-game',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
    {
        title: 'OFFSET',
        artists: ['JgoDev', 'LeenyRGB'].join(', '),
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/OFFSET',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
    {
        title: 'BOGFUL',
        artists: 'JgoDev',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/OFFSET',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
]

export default function Games() {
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
    const [isSeeking, setIsSeeking] = useState(false)
    const [wasPlayingBeforeSeek, setWasPlayingBeforeSeek] = useState(false)
    const [volume, setVolume] = useState(1)
    const [isMuted, setIsMuted] = useState(false)
    const [playbackError, setPlaybackError] = useState('')

    const game = playables[currentIndex]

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
                    height * 0.5 + (easedArray[index] / 255 - 0.5) * height * 0.65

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
        const nextIndex = (currentIndex + offset + playables.length) % playables.length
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
            const wasPlaying = !audio.paused
            wasPlayingDuringSeekRef.current = wasPlaying
            setWasPlayingBeforeSeek(wasPlaying)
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
            setIsPlaying(true)
            void playCurrentAudio()
        }
        wasPlayingDuringSeekRef.current = false
        setIsSeeking(false)
        setWasPlayingBeforeSeek(false)
    }

    const toggleMute = () => {
        const audio = audioRef.current
        if (!audio) return

        const nextMuted = !isMuted
        audio.muted = nextMuted
        if (!nextMuted) audio.volume = volume
        setIsMuted(nextMuted)
    }

    const handleVolumeInput = (event) => {
        const audio = audioRef.current
        if (!audio) return

        const nextVolume = Number(event.target.value)
        audio.volume = nextVolume
        audio.muted = nextVolume === 0
        setIsMuted(nextVolume === 0)
        if (nextVolume > 0) setVolume(nextVolume)
    }

    return (
        <>
            <div id='games'
                className="description"
                style={{ fontSize: '1.5rem', fontWeight: 'bold', textAlign: 'center', marginBottom: 0 }}
            >
                Or maybe a little game?
            </div>

            <div className="music-layout">
                <div className="media-select" role="listbox" aria-label="Choose a game">
                    {playables.map((game, index) => (
                        <div
                            className="game-option"
                            key={game.src}
                            style={{ backgroundImage: game.fg }}
                            onClick={() => playIndex(index)}
                        >
                            {game.title}
                            <br />
                            <p className="track-badge">{game.artist}</p>
                        </div>
                    ))}
                </div>
                <div className="music-featured-track">
                    <div className="portfolio-carousel">
                        <div className="carousel-card" style={{ backgroundImage: game.fg }}>
                            <canvas ref={canvasRef} id="oscilloscopeCanvas" className="oscilloscope"></canvas>
                            <h3
                                id="trackTitle"
                                className={`carousel-title${/\s/.test(game.title) ? '' : ' single-word-title'}`}
                            >
                                {game.title}
                            </h3>
                            <p className="track-badge">{game.artist}</p>
                            <p id="trackDesc">{game.desc}</p>
                        </div>
                    </div>
                    {playbackError && <p role="status">{playbackError}</p>}
                </div>
                <div className="music-player-container bio-card">
                    <div className="text-content">
                        <h1>I make games too!</h1>
                        <p>Although I've dabbled in the <span style={{ fontWeight: 'bold', backgroundColor: 'white', color: 'black', padding: '5px', paddingBottom: '2px' }}>
                            Unity
                        </span> and <span style={{ fontWeight: 'bold', backgroundColor: 'white', color: 'black', padding: '5px', paddingBottom: '2px' }}>
                                Unreal
                            </span> game engines, my only completed projects are in the form of <span style={{ color: '#DD4B25', fontWeight: 'bold' }}>
                                HTML
                            </span>, <span style={{ color: '#254BDD', fontWeight: 'bold' }}>
                                CSS
                            </span>, and and <span style={{ color: '#EFD81D', fontWeight: 'bold' }}>
                                JavaScript
                            </span> projects.
                        </p>
                        <ul>
                            <li>
                                I use <span style={{ fontWeight: 'bold', backgroundColor: 'white', color: 'black', padding: '5px', paddingBottom: '2px' }}>
                                    tldraw
                                </span> as my primary digital whiteboard.
                            </li>
                            <li>
                                Historically, I've used <span style={{ color: '#FFDE39', fontWeight: 'bold' }}>
                                    Miro
                                </span> but I hit too many paywalls.
                            </li>
                        </ul>

                        <p>
                            I make games of varying kinds, but stick to simple ones to dip my toes in the game development side of things.
                        </p>


                        <p>In the future, I log the creation of this content on <span style={{ color: '#FF0033' }}>
                            YouTube
                        </span> under <a style={{ color: '#006eff' }} href='https://youtube.com/@jgodev' target="_blank">JgoDev</a>.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}