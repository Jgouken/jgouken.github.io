import './Games.css'
import { getImageUrl } from './assetUrls.js'

const backgroundGradient = `linear-gradient(180deg, rgba(12,14,30,0), rgba(12,14,30,0), rgba(12,14,30,1))`
const foregroundGradient = `linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75))`

const playables = [
    {
        title: 'Text-Based-Game',
        artists: ['JgoDev', 'SavorySam'],
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/text-based-game',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
    {
        title: 'OFFSET',
        artists: ['JgoDev', 'LeenyRGB'],
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/OFFSET',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
    {
        title: 'BOGFUL',
        artists: ['JgoDev'],
        desc: 'A textured, lo-fi beat for the opening track.',
        src: 'https://jgouken.github.io/OFFSET',
        bg: `${backgroundGradient}, url("${getImageUrl('rhythmdoctor.png')}")`,
        fg: `${foregroundGradient}, url("${getImageUrl('jgouken.png')}")`
    },
]

export default function Games() {
    return (
        <>
            <div id='games'
                className="description"
                style={{ fontSize: '1.5rem', fontWeight: 'bold', textAlign: 'center', marginBottom: 0 }}
            >
                Or maybe a little game?
            </div>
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
                        <p className="track-badge">{game.artists.join(', ')}</p>
                    </div>
                ))}
            </div>
        </>
    );
}