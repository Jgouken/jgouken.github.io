import './AboutMe.css'

function getHumanReadableElapsed(targetDateString = '2018-04-12T00:00:00') {
    const start = new Date(targetDateString);
    const now = new Date();
    start.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    if (start > now) return 'In the future';

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();
    if (days < 0) {
        months--;
        const daysInPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        days += daysInPrevMonth;
    }
    if (months < 0) {
        years--;
        months += 12;
    }
    const parts = [];
    if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
    if (months > 0) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
    if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);

    return parts.length > 0 ? `${parts.join(', ')} ago` : 'Today';
}

const assetFiles = import.meta.glob('../{audio,images}/**/*', {
    eager: true,
    import: 'default',
    query: '?url',
})

function getImageUrl(filename) {
    const path = `../images/${filename}`
    const url = assetFiles[path]
    if (typeof url !== 'string') {
        throw new Error(`Image file not found: ${path}`)
    }
    return url
}

export default function AboutMe() {
    const elapsedTime = getHumanReadableElapsed('2018-04-12T00:00:00');

    return (
        <div className='about-me'>
            <div className="split-section">
                <div className="text-content">
                    <h1>Hi, I'm Jgouken!</h1>
                    <p>I'm an undergraduate Software Engineering B.S. major graduating <span style={{ color: '#00c3ff', fontWeight: 'bold' }}>
                        May 2030
                    </span>.</p>
                    <p>
                        I started programming exactly{' '}
                        <span style={{ color: '#a6ff00', fontWeight: 'bold' }}>
                            {elapsedTime}
                        </span> on April 12th, 2018. My first project was a moderation and fun-based discord bot.
                    </p>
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
                </div>

                <div className="image-content">
                    <img src={getImageUrl('JgoDevLogo.png')} />
                </div>
            </div>
        </div>
    );
}