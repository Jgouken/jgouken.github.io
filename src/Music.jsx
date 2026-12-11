import { useEffect, useRef, useState } from 'react'

const musicTracks = [
    {
        title: 'Splintered',
        artist: 'Jgouken',
        desc: 'A textured, lo-fi beat for the opening track.',
        src: '/audio/splintered.mp3',
        bg: 'linear-gradient(180deg, rgba(12,14,30,0.9), rgba(12,14,30,0.45)), url("/images/jam.png")',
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

    const [currentIndex, setCurrentIndex] = useState(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [seekValue, setSeekValue] = useState(0)
    const [playbackError, setPlaybackError] = useState('')

    const track = musicTracks[currentIndex]

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return undefined

        const context = canvas.getContext('2d')
        if (!context) return undefined

        let animationFrame
        const resizeCanvas = () => {
            const ratio = window.devicePixelRatio || 1
            canvas.width = canvas.clientWidth * ratio
            canvas.height = canvas.clientHeight * ratio
            context.setTransform(ratio, 0, 0, ratio, 0, 0)
        }

        const draw = () => {
            const width = canvas.clientWidth
            const height = canvas.clientHeight
            context.clearRect(0, 0, width, height)

            const analyser = analyserRef.current
            if (analyser) {
                const timeArray = new Uint8Array(analyser.fftSize)
                analyser.getByteTimeDomainData(timeArray)
                context.lineWidth = 2
                context.strokeStyle = 'rgba(255,150,80,0.75)'
                context.beginPath()
                const slice = width / timeArray.length

                for (let index = 0; index < timeArray.length; index += 1) {
                    const x = index * slice
                    const y = height * 0.5 + (timeArray[index] / 255 - 0.5) * height * 0.65
                    if (index === 0) context.moveTo(x, y)
                    else context.lineTo(x, y)
                }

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

    const changeTrack = (offset, autoPlay = !audioRef.current?.paused) => {
        const nextIndex = (currentIndex + offset + musicTracks.length) % musicTracks.length
        const nextTrack = musicTracks[nextIndex]
        const audio = audioRef.current

        setCurrentIndex(nextIndex)
        setCurrentTime(0)
        setDuration(0)
        setSeekValue(0)
        setPlaybackError('')

        if (!audio) return
        audio.pause()
        audio.src = nextTrack.src
        audio.load()

        if (autoPlay) {
            audio.play().catch(() => {
                setPlaybackError('Unable to play this track.')
            })
        }
    }

    const togglePlay = async () => {
        const audio = audioRef.current
        if (!audio) return

        if (audio.paused) {
            try {
                const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
                if (!AudioContextConstructor) {
                    throw new Error('Web Audio is not supported by this browser.')
                }

                if (!audioContextRef.current) {
                    const audioContext = new AudioContextConstructor()
                    const source = audioContext.createMediaElementSource(audio)
                    const analyser = audioContext.createAnalyser()
                    analyser.fftSize = 2048
                    source.connect(analyser)
                    analyser.connect(audioContext.destination)
                    audioContextRef.current = audioContext
                    analyserRef.current = analyser
                }

                if (audioContextRef.current.state === 'suspended') {
                    await audioContextRef.current.resume()
                }
                await audio.play()
                setPlaybackError('')
            } catch {
                setPlaybackError('Unable to play this track.')
            }
        } else {
            audio.pause()
        }
    }

    const handleSeekInput = (event) => {
        const audio = audioRef.current
        if (!audio) return

        if (!isUserSeekingRef.current) {
            wasPlayingDuringSeekRef.current = !audio.paused
            isUserSeekingRef.current = true
            if (!audio.paused) audio.pause()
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
            audio.play().catch(() => {
                setPlaybackError('Unable to play this track.')
            })
        }
        wasPlayingDuringSeekRef.current = false
    }

    return (
        <>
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
                            onClick={() => changeTrack(-1)}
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
                            onClick={() => changeTrack(1)}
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
                        {playbackError && <p role="status">{playbackError}</p>}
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
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => changeTrack(1, true)}
                    onError={() => setPlaybackError('Could not load this audio track.')}
                />
            </div>
        </>
    )
}
