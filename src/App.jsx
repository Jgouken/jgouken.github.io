import { useEffect, useRef } from 'react'
import './App.css'
import Music from './Music.jsx'
import arrowImage from '../images/arrow.png'
import AboutMe from './AboutMe.jsx'
import Games from './Games.jsx'
import { getImageUrl } from './assetUrls.js'

const now = new Date();
var tapHappenOnce = false

function getGreeting() {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const dayOfWeek = now.getDay();
  const hour = now.getHours();

  const isNthWeekday = (m, weekday, n) =>
    month === m && dayOfWeek === weekday && Math.ceil(day / 7) === n;

  const isLastWeekday = (m, weekday) =>
    month === m && dayOfWeek === weekday && day + 7 > new Date(year, m, 0).getDate();

  if (month == 1 && day == 1) return 'HAPPY NEW YEAR!!';
  if (month == 2 && day == 2) return 'HAPPY GROUNDHOG DAY!!';
  if (month == 2 && day == 14) return "HAPPY VALENTINE'S DAY!!";
  if (month == 3 && day == 17) return "HAPPY ST. PATRICK'S DAY!!";
  if (month == 4 && day == 1) return "HAPPY APRIL FOOLS' DAY!!";
  if (month == 4 && day == 22) return 'HAPPY EARTH DAY!!';
  if (month == 5 && day == 5) return 'HAPPY CINCO DE MAYO!!';
  if (month == 6 && day == 19) return 'HAPPY JUNETEENTH!!';
  if (month == 7 && day == 4) return 'HAPPY 4TH OF JULY!!';
  if (month == 10 && day == 31) return 'HAPPY HALLOWEEN!!';
  if (month == 11 && day == 11) return 'HAPPY VETERANS DAY!!';
  if (month == 12 && day == 24) return 'MERRY CHRISTMAS EVE!!';
  if (month == 12 && day == 25) return 'MERRY CHRISTMAS!!';
  if (month == 12 && day == 31) return "HAPPY NEW YEAR'S EVE!!";

  if (isNthWeekday(1, 1, 3)) return 'HAPPY MLK JR. DAY!!';
  if (isNthWeekday(2, 1, 3)) return "HAPPY PRESIDENTS' DAY!!";
  if (isNthWeekday(5, 0, 2)) return "HAPPY MOTHER'S DAY!!";
  if (isLastWeekday(5, 1)) return 'HAPPY MEMORIAL DAY!!';
  if (isNthWeekday(6, 0, 3)) return "HAPPY FATHER'S DAY!!";
  if (isNthWeekday(9, 1, 1)) return 'HAPPY LABOR DAY!!';
  if (isNthWeekday(10, 1, 2)) return "HAPPY INDIGENOUS PEOPLES' DAY!!";
  if (isNthWeekday(11, 4, 4)) return 'HAPPY THANKSGIVING!!';

  if (hour >= 0 && hour < 6) return 'GET SOME SLEEP!';
  if (hour < 12) return 'GOOD MORNING!';
  if (hour < 18) return 'GOOD AFTERNOON!';
  return 'GOOD EVENING!';
}


function getGroundURL() {
  let currentMonth = now.getMonth() + 1

  if (currentMonth == 12) {
    return getImageUrl('groundice.png');
  } else return getImageUrl('ground.png');
}

function App() {
  const tapScreenRef = useRef(null)
  const scrollMoreRef = useRef(null)

  useEffect(() => {
    let i = 1
    const intervals = []
    const animationIntervals = new Map()
    const fadeIntervals = new Map()

    const ground = document.getElementById('groundbg')
    ground.style.background = `url('${getGroundURL()}')`

    const clearArrowInterval = (intervalMap, arrow) => {
      const interval = intervalMap.get(arrow)
      if (interval !== undefined) {
        window.clearInterval(interval)
        intervalMap.delete(arrow)
      }
    }

    const launchArrow = (clickX, clickY, bottomY) => {
      const playArea = document.getElementById('playArea')
      const arrow = document.getElementById(`arrow${i}`)
      if (!ground || !playArea || !arrow) return

      clearArrowInterval(animationIntervals, arrow)
      clearArrowInterval(fadeIntervals, arrow)

      const oldArrowIndex = i > 10 ? i - 10 : i + 10
      const oldArrow = document.getElementById(`arrow${oldArrowIndex}`)
      if (oldArrow) {
        clearArrowInterval(fadeIntervals, oldArrow)
        let oldOpacity = 1
        const fadeInterval = window.setInterval(() => {
          oldOpacity -= 0.02
          oldArrow.style.opacity = Math.max(0, oldOpacity)
          if (oldOpacity <= 0) {
            window.clearInterval(fadeInterval)
            if (fadeIntervals.get(oldArrow) === fadeInterval) fadeIntervals.delete(oldArrow)
          }
        }, 10)
        fadeIntervals.set(oldArrow, fadeInterval)
        intervals.push(fadeInterval)
      }

      arrow.style.width = '10vw'
      const playAreaRect = playArea.getBoundingClientRect()
      const groundRect = ground.getBoundingClientRect()
      const arrowWidth = arrow.offsetWidth
      const arrowHeight = arrow.offsetHeight
      const targetX = clickX - playAreaRect.left
      const groundY = groundRect.top - playAreaRect.top
      const clickedTargetY = clickY - playAreaRect.top
      const horizontalSpread = playAreaRect.width * 0.2
      const arrowRadius = Math.hypot(arrowWidth, arrowHeight) / 2
      const endY = bottomY === undefined
        ? groundY
        : bottomY - playAreaRect.top - arrowRadius
      const targetY = bottomY === undefined
        ? Math.min(clickedTargetY, groundY)
        : Math.min(clickedTargetY, endY)
      const startX = Math.min(
        Math.max(
          targetX + (Math.random() * 2 - 1) * horizontalSpread,
          arrowWidth / 2,
        ),
        playAreaRect.width - arrowWidth / 2,
      )
      const startY = -arrowRadius - 1

      const dx = targetX - startX
      const dy = targetY - startY
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance === 0) return

      const dirX = dx / distance
      const dirY = dy / distance
      const totalDy = endY - startY
      const totalDx = dirX * totalDy / dirY
      const endX = startX + totalDx

      const speed = Math.random() * 5 + 5
      const targetSteps = Math.ceil(distance / speed)
      const remainingDistance = Math.sqrt((endX - targetX) ** 2 + (endY - targetY) ** 2)
      const remainingSteps = Math.ceil(remainingDistance / speed)
      const steps = targetSteps + remainingSteps
      let step = 0

      arrow.style.left = `${startX - arrowWidth / 2}px`
      arrow.style.top = `${startY - arrowHeight / 2}px`
      arrow.style.opacity = '1'
      arrow.style.zIndex = '1'

      const landInterval = window.setInterval(() => {
        step += 1
        const isBeforeTarget = step <= targetSteps
        const segmentStep = isBeforeTarget ? step : step - targetSteps
        const segmentSteps = isBeforeTarget ? targetSteps : remainingSteps
        const segmentStartX = isBeforeTarget ? startX : targetX
        const segmentStartY = isBeforeTarget ? startY : targetY
        const segmentEndX = isBeforeTarget ? targetX : endX
        const segmentEndY = isBeforeTarget ? targetY : endY
        const centerX = segmentStartX + ((segmentEndX - segmentStartX) * segmentStep / segmentSteps)
        const centerY = segmentStartY + ((segmentEndY - segmentStartY) * segmentStep / segmentSteps)
        const angle = Math.atan2(endY - startY, endX - startX) * (180 / Math.PI)

        arrow.style.left = `${centerX - arrowWidth / 2}px`
        arrow.style.top = `${centerY - arrowHeight / 2}px`
        arrow.style.transform = `rotate(${angle}deg)`

        if (step >= steps) {
          window.clearInterval(landInterval)
          if (animationIntervals.get(arrow) === landInterval) animationIntervals.delete(arrow)
          arrow.style.left = `${endX - arrowWidth / 2}px`
          arrow.style.top = `${endY - arrowHeight / 2}px`
        }
      }, 10)
      animationIntervals.set(arrow, landInterval)
      intervals.push(landInterval)
      i = i >= 20 ? 1 : i + 1
    }

    const handleClick = (event) => {
      launchArrow(event.clientX, event.clientY)

      const tapScreen = tapScreenRef.current
      const scrollMore = scrollMoreRef.current

      if (!tapScreen || !scrollMore || tapHappenOnce) return
      tapHappenOnce = true;

      let opacity = 0.5
      const fadeInterval = window.setInterval(() => {
        opacity -= 0.01
        tapScreen.style.opacity = String(Math.max(0, opacity))
        if (opacity <= 0 && scrollMore.style.opacity < 0.5) {
          window.clearInterval(fadeInterval)
          tapScreen.style.display = 'none'
          scrollMore.style.display = ''

          const fadeInInterval = window.setInterval(() => {
            opacity += 0.01
            scrollMore.style.opacity = String(Math.max(0, opacity))
            if (opacity >= 0.5) {
              window.clearInterval(fadeInInterval)
              setTimeout(() => {
                const fadeOutInterval = window.setInterval(() => {
                  opacity -= 0.01
                  scrollMore.style.opacity = String(Math.max(0, opacity))
                  if (opacity <= 0) {
                    window.clearInterval(fadeOutInterval)
                  }
                }, 10)
              }, 5000)
            }
          }, 10)
          intervals.push(fadeInterval)
        }
      }, 10)
      intervals.push(fadeInterval)
    }

    const rainInterval = window.setInterval(() => {
      const pageContent = document.querySelector('.fullbody')
      if (!pageContent) return
      const pageBottom = pageContent.getBoundingClientRect().bottom
      launchArrow(
        Math.random() * window.innerWidth,
        Math.random() * 700,
        pageBottom,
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

    function startSnow() {
      if (document.querySelector('.snowflake')) return;

      const snowflakeCount = 35;

      for (let i = 0; i < snowflakeCount; i++) {
        const flake = document.createElement('img');
        flake.src = getImageUrl('snowflake.png');
        flake.alt = '';
        flake.className = 'snowflake';

        const size = Math.random() * 16 + 10;
        const duration = Math.random() * 6 + 6;
        const delay = Math.random() * -12;

        flake.style.left = `${Math.random() * 100}vw`;
        flake.style.width = `${size}px`;
        flake.style.opacity = Math.random() * 0.6 + 0.4;
        flake.style.animationDuration = `${duration}s`;
        flake.style.animationDelay = `${delay}s`;

        document.body.appendChild(flake);
      }
    }

    if (now.getMonth() + 1 === 12) {
      startSnow();
    }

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
        <div className="scrollMore" id="scrollMore" ref={scrollMoreRef} style={{ opacity: 0 }}>
          SCROLL DOWN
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
              fontSize: 'clamp(1.25rem, 5vw, 3rem)',
              marginTop: '0.5rem',
              color: '#FF5200'
            }}
          >
            {getGreeting()}
          </div>
        </div>
        <div className="arrowLayer">
          {Array.from({ length: 20 }, (_, index) => (
            <img
              className="arrow"
              id={`arrow${index + 1}`}
              src={arrowImage}
              alt=""
              key={index}
              draggable="false"
            />
          ))}
        </div>
      </div>

      <div className="groundbg" id="groundbg"></div>

      <div className="fullbody">
        <div className="full-width-tabs">
          <div className="tabs-grid">
            <a className="tab" href="#aboutMe">About Me</a>
            <a className="tab" href="#music">Music</a>
            <a className="tab" href="#games">Games</a>
            <a className="tab" href="#experience">Experience</a>
          </div>
        </div>

        <AboutMe />
        <Music />
        <Games />
      </div>
    </>
  )
}

export default App
