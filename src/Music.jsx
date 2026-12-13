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
                    <div className="music-layout">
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
                        <div className="music-featured-track">
                            <div className="portfolio-carousel">
                                <div className="carousel-card" style={{ backgroundImage: track.fg }}>
                                    <canvas ref={canvasRef} id="oscilloscopeCanvas" className="oscilloscope"></canvas>
                                    <h3 id="trackTitle">{track.title}</h3>
                                    <p className="track-badge">{track.artist}</p>
                                    <p id="trackDesc">{track.desc}</p>
                                </div>
                            </div>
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
                        <div className="music-player-container">
                            <div className="text-content">
                                <h1>I make music!</h1>
                                <p>It was a boring <span style={{ color: '#fbff00', fontWeight: 'bold' }}>
                                    Summer of 2023
                                </span>, a friend of mine and I created our first ever "song" we called "<a target='_blank' href='https://www.beepbox.co/#9n31s7k9l00e0vt2ma7g0vj0dr3i0o441T0v0u11f0qg01d04w1h0E0T0v0u10f0qg01d04w2h0E0T1v1u17f0q00d03A1F0B0Q200ePb793E3617628637T2v1u15f10w4qw02d03w0E0b4yp4hkh78yc01Ah5h4sy8M0alBpm8g00O-QQd5oxO-QlpOcz8OclpNlE8Osz8NlD018Pd3cQ4h9Tu3cPd7xCpgp2ftGttE_iE2ElE1QmEKyWbGZtQfR-bMqZFRSzQgmE_G23W23Z7-E_WfZFROYvWoLWqqkOYQQQRsLbsZNVHEemVLCGJeKQuGFh_QvXFROYug0INp0gtRBlBcOZlUkPHPk9RWo05cL0lXh_tlV8KldnB2VdRuibBTlV8KcF2CgpwKpCpAi6cp2Cfx3rCXKYQbz0bgCibBjlVgKjtnAyVtRuibBPtVgKndTx58pKXKlpClCidCzXEzFAzFAzFAzFAzFAzFAzFChQOhQOhQOhQOhOoF7j970y4tcOfdT_8WXKOeKXIzHKX8WXKOeKXIzHKX8WXKV7ntShRTtAttTp7ntShT-4ahRTtAs2a6ahRTtZ12Q2Q2S2IOYFyQObj8JioHCnKO0mGG5GGxrcYlXbXFjMJTvUIyAnIgJNwcb2bUwbgbgb8yQyQ2Q2QyQyQ2Q2QyMUIyb8yQyX0J0J0JwJ8J0J0J8J8J0J0J8JwJoI6bkb8-sDxyeKHIzHGX8WWKOeY8gczGGH8V48wi8WXK-21kQuDAyVeibAV8KjAyVSibAUf8oHClpna2VKibAV8KjAyVeibAV8KjCmpmnlBsEbAV8KjAyVeibAV8KrAyVepoDzZjxCAzVUnkYAn9OhsD95OsAncOhsDfLOIKHaITE_kHCZ7UCRPubZlhPq_d55CYnVEPq_91W2oDmgBq3DrVSpfpsN6ez75HKX5HKX5HKX50FB0wJ0JoJ8J0J0J8J8J0J0J8J8J0J0J8J8KwbgbibibgbgbibiaDL49pXOkauZVa6tHTki11Q2KXM2DcPqXLdFEN0Ck35I5F5OIAmEmAnaOhqxqhsGza5G5Vj95G5F5OIAmEmAnaOhqxqhsGzsXJ-KXPWsPdHKYShXUJoJ9jgbibiaDL44eFCeEgN2HMgtgAvw6bkbikQ2QyQBd0J8J9yQyQy-W4t17ghQ4t17ghQ4t17EkkkkkkkkkkkkktXKW1ntU1jCpJtTCw0' style={{ color: '#00ff95', fontWeight: 'bold' }}>
                                        Oven-Baked Ashes
                                    </a>".</p>
                                <ul>
                                    <li>
                                        I use <span style={{ color: '#ff9900' }}>FL Studio</span> as my primary DAW.
                                    </li>
                                    <li>
                                        Historically, I've used <span style={{ color: '#ae00ff' }}>BeepBox</span> and <span style={{ color: '#ea00ff' }}>UltraBox</span> as my music making machines.
                                    </li>
                                </ul>

                                I often do in game-like retro EDM house or whatever music across my <span style={{ color: '#FF0033' }}>YouTube</span> channels:
                                <ul>
                                    <li>
                                        <a style={{ color: '#FF4100' }} href='https://youtube.com/@jgouken' target="_blank">Jgouken</a>, typically for remixes of already-made songs/samples.
                                    </li>
                                    <li>
                                        <a style={{ color: '#E44FFF' }} href='https://youtube.com/@jgmp3' target="_blank">Jgmp3</a>, still a more professional outlet for my released music.
                                    </li>
                                    <li>
                                        <a style={{ color: '#006eff' }} href='https://youtube.com/@jgodev' target="_blank">JgoDev</a>. Though I don't release music under this name, this denotes music within my games.
                                    </li>
                                </ul>
                            </div>
                        </div>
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
