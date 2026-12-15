
const get=s=>document.querySelector(s);
get('#split').oninput=e=>get('.frame').style.setProperty('--cut',e.target.value+'%');
function choices(parent,data,select){
 const buttons=data.map((row,i)=>{let b=document.createElement('button');b.textContent=row[0];b.onclick=()=>{buttons.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));select(row)};get(parent).appendChild(b);return b});buttons[0].click()
}
choices('.choices',[
['Aqueduct','aqueduct','The closing gap','Time a jump onto the shoulder as it passes the arch. Let a climber remove armor or prepare grips before the ankle seals break. Leave a lower landing for players who miss.'],
['Ford','river','At the waterline','A low arch and a dock put the foot in human scale. Spray should mark the actual footprint of danger. Keep the high bank readable through it and the citadel above it.'],
['Aftermath','aftermath','A road of footprints','Hold the view after the last impact. A missing pier, shallow pools and broken trunks should still tell the story after all the particles have faded. If the citadel held, let a bell carry over the valley and listen for any mills still turning.'],
['Intact valley','valley','The view back to the gate','Frame the city above the meandering water. Use the arches as a distance marker and the forest to reveal the King piece by piece. In the playable valley, a wooded spur hides the citadel until the road turns north.'],
['Ruined valley','scar','A different way home','Break the span and the old temple while keeping the skyline intact. The next group enters a clean copy of the builders’ master world.']
],r=>{get('#full').href=get('#plate').src=r[1]+'.png';get('#plate').alt=r[2]+'. '+r[3];get('#title').textContent=r[2];get('#copy').textContent=r[3]});
// Keep each objective with its consequence when a phone stacks the cells.
document.querySelectorAll('#design table').forEach(table => {
  const headings = table.tHead.rows[0].cells
  if (headings.length > 3) return
  for (const row of table.tBodies[0].rows) {
    for (let i = 1; i < row.cells.length; i++) {
      const label = document.createElement('span')
      label.className = 'column-label'
      label.setAttribute('aria-hidden', 'true')
      label.textContent = headings[i].textContent
      row.cells[i].prepend(label)
    }
  }
  table.classList.add('stackable')
})

const chapters=[...document.querySelectorAll('details')];
function update(){get('#all').textContent=chapters.every(el=>el.open)?'Collapse all':'Expand all'}
chapters.forEach(el=>el.ontoggle=update);get('#all').onclick=()=>{const state=chapters.some(el=>!el.open);chapters.forEach(el=>el.open=state);update()};


// The links work as a linear document without scripts. With scripts, show one
// choice at a time and retain a link to the current painting or mechanism.
function selector(links, onChange) {
  const controls = [...document.querySelectorAll(links)]
  const panes = controls.map(link => document.getElementById(link.hash.slice(1)))
  function show(index, remember = true) {
    if (index < 0 || index >= panes.length) return
    panes.forEach((panel, i) => {
      panel.hidden = index !== i
      if (i === index) controls[i].setAttribute('aria-current', 'true')
      else controls[i].removeAttribute('aria-current')
    })
    onChange(index, panes[index], controls.length)
    if (remember) {
      try { history.replaceState(null, '', controls[index].hash) }
      catch { /* File viewers can disallow updating the address. */ }
    }
  }
  controls.forEach((link,i) => link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    show(i)
  })
  show(0, false)
  return (hash, remember = false) => {
    const index = controls.findIndex(link => link.hash === hash)
    if (index === -1) return false
    show(index, remember)
    return true
  }
}

const selectAct = selector('.sequence a', (index, el, total) => {
  get('#earlier').disabled = index === 0
  get('#later').disabled = index === total-1
  get('#act-count').textContent = (index+1) + ' / ' + total
  get('#earlier').onclick = () => selectAct('#' + el.previousElementSibling.id, true)
  get('#later').onclick = () => selectAct('#' + el.nextElementSibling.id, true)
})
get('.pager div').hidden = false

const markers = [...document.querySelectorAll('.markers button')]
const rigImages = [...document.querySelectorAll('.drawing img')]
let previousFront = '#ankles'
const selectPart = selector('.target-list a', (i, panel) => {
  const view = markers[i].dataset.view
  const facing = view === 'front'
  if (facing) previousFront = '#' + panel.id
  rigImages[0].hidden = !facing
  rigImages[1].hidden = facing
  markers.forEach((point,index) => {
    point.hidden = point.dataset.view !== view
    point.setAttribute('aria-pressed', i === index)
  })
  get('#rotate').textContent = facing ? 'View back ↻' : 'View front ↻'
  get('#rotate').onclick = () => selectPart(facing ? '#backplate' : previousFront, true)
})
markers.forEach(point => point.onclick = () => selectPart('#' + point.dataset.place, true))
get('.markers').hidden = get('#rotate').hidden = false

function openChapter() {
  const hash = location.hash
  if (!hash) return
  let section
  if (selectAct(hash)) section = get('.sequence')
  else if (selectPart(hash)) section = get('.anatomy')
  else {
    section = document.getElementById(hash.slice(1))
    if (section?.tagName !== 'DETAILS') return
    section.open = true
  }
  // A fresh visit can scroll to the inner fragment again after images load.
  // Keep the selectors in view when the browser makes that second jump.
  const panel = document.getElementById(hash.slice(1))
  if (panel !== section) {
    const offset = panel.getBoundingClientRect().top - section.getBoundingClientRect().top
    panel.style.scrollMarginTop = (offset + 16) + 'px'
  }
  section.scrollIntoView({behavior:'instant',block:'start'})
}
window.addEventListener('hashchange', openChapter)
openChapter()

const film = get('#raid')
const scenes = [...document.querySelectorAll('#scenes button')]
function showScene() {
  const active = scenes.filter(b => +b.dataset.sec <= film.currentTime).at(-1)
  scenes.forEach(b => b.setAttribute('aria-pressed', b === active))
}
function watch(t) {
  stopReplay()
  film.scrollIntoView({block:'center', behavior:'instant'})
  film.currentTime = Math.min(t, 675.7)
  film.play().catch(() => {}) // Native controls remain available if autoplay is blocked.
}
scenes.forEach(b => b.onclick = () => watch(+b.dataset.sec))
film.ontimeupdate = showScene
showScene()

// Only request the stream when the viewer asks to play it. Keep the original
// downloadable even if MediaSource or the connection is unavailable.
const memoryFilm = get('#memory-film')
const premiere = get('#premiere')
const sceneIndex = get('#scene-index')
const manifest = 'blue/main.m3u8'
let stream, targetTime = 0
function filmUnavailable() {
  stream?.destroy()
  stream = undefined
  memoryFilm.removeAttribute('src')
  memoryFilm.load()
  memoryFilm.controls = false
  premiere.hidden = false
  get('#stream-message').hidden = false
}
function watchMemory(time = 0) {
  stopReplay()
  film.pause()
  get('#stream-message').hidden = true
  premiere.hidden = true
  memoryFilm.controls = true
  memoryFilm.scrollIntoView({block:'center',behavior:'instant'})
  targetTime = Math.min(876, time)
  if (!memoryFilm.src && !stream) {
    if (window.Hls?.isSupported()) {
      stream = new Hls({ capLevelToPlayerSize: true, startPosition: targetTime, maxBufferLength: 24,
        maxMaxBufferLength: 32, maxBufferSize: 12000000, backBufferLength: 32 })
      stream.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) filmUnavailable() })
      stream.loadSource(manifest)
      stream.attachMedia(memoryFilm)
    } else if (memoryFilm.canPlayType('application/vnd.apple.mpegurl')) {
      memoryFilm.src = manifest
    } else return filmUnavailable()
  }
  if (memoryFilm.readyState) memoryFilm.currentTime = targetTime
  memoryFilm.play().catch(error => {
    // On mobile, a second tap may be necessary to start playback with sound.
    if (error.name === 'NotSupportedError') filmUnavailable()
  })
}
memoryFilm.onloadedmetadata = () => { memoryFilm.currentTime = targetTime }
memoryFilm.onplay = () => { film.pause(); stopReplay() }
memoryFilm.onerror = () => { if (!stream && memoryFilm.src) filmUnavailable() }
memoryFilm.ontimeupdate = () => {
  if (memoryFilm.readyState && document.activeElement !== sceneIndex) {
    const active = [...sceneIndex.options].filter(o => +o.value <= memoryFilm.currentTime).at(-1)
    if (active) sceneIndex.value = active.value
  }
}
sceneIndex.onchange = () => { watchMemory(+sceneIndex.value); memoryFilm.focus({preventScroll:true}) }
premiere.onclick = () => watchMemory()
premiere.hidden = false
sceneIndex.disabled = false
document.querySelectorAll('[data-film]').forEach(button => {
  button.onclick = () => watchMemory(+button.dataset.film)
})
film.onplay = () => { memoryFilm.pause(); stopReplay() }
get('#to-map').onclick = () => {
  memoryFilm.pause()
  setRoute('memory', memoryFilm.currentTime)
}

// Each location links to a recorded arrival in the ford, city and siege runs.
const places = [
  ['High Barrows',404,72,0,0,475],
  ['Elderwood',134,164,64,61,544],
  ['Aqueduct',106,239,125,109,586.4],
  ['Braided Ford',90,480,214,null,null],
  ['Sunken City',371,330,null,194,647.8],
  ['Oxbow',359,611,397,339,267.3],
  ['Sun Ferry',555,553,435,381,215.1],
  ['Citadel',501,236,541,481,87.8]
]
const chaptersByRoute = {
  memory:[
    [0,7,'Before the horns','The defenders gather inside the citadel. In a moment, a scout will bring Captain Mara the news from the river.'],
    [62.1,7,'Second company','A flash of blue in a column of royal soldiers. Sergeant Tern recognizes the scarf before Mara says a word.'],
    [87.8,7,'Thirty-seven fools','Mara puts her speech away. Listen for the promise she asks her company to make to any enemy who surrenders.'],
    [157.1,7,'Who do we kneel to?','The reply from the ranks lands as the gates open. Watch the rush to the winch and the line taking shape in the gateway.'],
    [175.5,7,'Out onto the road','The invaders have lost their foothold. The company pushes past the last houses towards the bend.'],
    [215.1,6,'Along the water','The royal line has fallen back around the bend. The low road is the quick way out. Remember the heights above it for the return.'],
    [267.3,5,'The mill quarter','The line bends round the water. The company needs to clear the road and stay long enough to secure it.'],
    [314.1,4,'Into the streets','The defenders take the town crossing. The army can also be pushed back through the ford. The King will make his own choice.'],
    [370.4,2,'Keep the water back','The company catches the royal line at the arches. A detour to the engineers here will limit the flood on the way home.'],
    [418.5,1,'Through the firs','The weir crew is clear. Now there is only a wooded spur between the company and the siege camp.'],
    [450.6,0,'The last pursuit','The retreating soldiers lead the company into the pass. The citadel lies behind them, nearly a thousand blocks away by road.'],
    [465.8,0,'Let them run','Tern thinks it is over. The soldiers turn and run. One mage comes back for the wounded.'],
    [475,0,'Hold the shield','Six raiders have rescue duty. Watch the shield strength and the count of soldiers who have made it off the road.'],
    [484.6,0,'Above the valley','The marker changes from the company to the King. He can see his own men on the road, and he takes the step anyway.'],
    [495.4,0,'All seven clear','The last soldier is out. Mara’s brother reaches safety with less than a quarter of the shield’s strength left. He will return the favor.'],
    [507.2,0,'Take the high ground','The camp breaks apart under the King’s feet. The same road you fought to take now leads straight back to the citadel.'],
    [544,1,'Race the column','Look for the gaps between the trees. The party can stay with the feet or try to beat him to the stone arches.'],
    [586.4,2,'The high crossing','Watch the arm as he passes the aqueduct. Raiders get aboard with both seals still holding.'],
    [647.8,4,'Back through town','The streets bring the party alongside the King. The defenders have already damaged both seals, and the rooftops are disappearing.'],
    [731.3,4,'The first seal gives','The left seal breaks. Only fifteen percent remains on the other side. The next few seconds will decide where he falls.'],
    [743.7,4,'On his knees','Both seals are gone and the King drops an arm. The party has a short climb and one long way down.'],
    [806.4,4,'Inside the crown','The plate takes its first hit. The King thrashes to throw the climbers clear. Only the rune underneath can finish him.'],
    [813.1,4,'Stone gives way','The crown is open. Watch how long the fighters have to hold on to finish the job.'],
    [834.9,4,'One last push','He rises again. His ankles have reformed at a quarter strength, but the damage inside the crown has held.'],
    [846.6,4,'The bell','The last blow lands with 593 blocks of road left to the citadel. The bell carries across the ruins. Stay for Mara’s answer.']
  ],
  river:[
    [0,0,'The original awakening','Watch the tree on his shoulder. As the King pushes himself upright, the forest floor peels away and the raid scatters.'],
    [64,1,'Among the firs','The trees put his size in perspective. Stay with a heel for the next opening or cut through the woods to get ahead.'],
    [125,2,'Above the road','The aqueduct crosses his path at shoulder height. Reach the span before he does and you can try to board him.'],
    [168,3,'West at the fork','The ridge divides the raid. On this run the King turns towards the teal banners and leaves the city standing.'],
    [214,3,'A slip in the river','Look closely at his footing. The river takes a step out from under him. The raid gets a few seconds to close on his ankles.'],
    [300,3,'Out of the water','There is a price to following his heels through the shallows. The shortest way back into the fight is across the bend.'],
    [397,5,'The road turns','The two routes meet south of the ridge. From here every step he takes brings the citadel closer.'],
    [435,6,'At the landing','The left seal is nearly gone. The moment it gives way, the King shifts his weight and the fight moves to the other side.'],
    [479,6,'The last approach','One ankle still holds. Watch the party bunch up on the road as the ruins close in and he climbs towards the gate.'],
    [541,7,'The last seal breaks','The second seal breaks. With 74 blocks left to the gate, the King goes down on one knee. Take the arm and hold on through the shake.'],
    [611,7,'Inside the crown','The climbers have to break through the last layer of stone. The exposed rune is the only place to land the killing blow.'],
    [632.2,7,'Back on his feet','Both seals reform at a quarter strength. The crown is open and he is walking again. The climbers have to finish the fight on the move.'],
    [643,7,'The King falls','The killing blow comes 47 blocks short of the gate. His last movement is a hazard in its own right. The chest opening at the end belongs to this earlier build.']
  ],
  city:[
    [0,0,'A smaller company','Ten raiders start at the old burial hill. This time the road takes them through the city, with both seals still intact.'],
    [61,1,'Through the trees','The King cuts a path between the firs. A small party has to choose how many fighters it can spare to run ahead.'],
    [109,2,'The first crossing','Look at how many sections have already come loose. Once he passes the arches, the raid has to find its next way up.'],
    [137,4,'East at the fork','The gold route turns away from the water, following the old road between the ridge and the city wall.'],
    [194,4,'Through the city','He walks straight into the streets. Roofs give the party a height advantage, until he takes the buildings apart.'],
    [279,4,'Beyond the walls','The party has lost time in the streets. The two seals still hold as the road swings east towards the ferry.'],
    [339,5,'The bend','The river route comes back into view. The spread of the city is behind them and the road is narrowing again.'],
    [381,6,'The ferry landing','The citadel is in sight again. The party can cut across the bend to meet him before the last climb.'],
    [428,6,'The uphill fight','With both seals still intact, the raiders have to spend the last stretch of road breaking the seals.'],
    [481,7,'The last defense','The King is nearly at the gate. The party has one last chance to bring him to his knees.'],
    [566.7,7,'The gate falls','The right seal survives with 11% health and the left with 18%. The King breaks through and the ten raiders lose the defense.']
  ]
}
const slider = get('#counter')
const labels = places.map(([name,x,y,ford,city,memory]) => {
  const button = document.createElement('button')
  button.textContent = name
  button.style.left = x / 6.4 + '%'
  button.style.top = y / 6.4 + '%'
  button.onclick = () => {
    if (branch === 'memory' && memory !== null) return setRoute('memory', memory)
    const target = ford === null ? 'city' : city === null ? 'river' : branch
    setRoute(target, target === 'river' ? ford : city)
  }
  get('#places').append(button)
  return button
})
const tabs = [...document.querySelectorAll('.tabs button')]
const turn = journeys.memory.findIndex(p => p.length > 3)
const path = samples => samples.length ? 'M' + samples.map(p => p[1]+','+p[2]).join(' ') : ''
const clock = t => Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2,'0')
let branch, rows, stops, current, frame, previous, replayTime
const stats = [...document.querySelectorAll('#telemetry dt')]
const readings = [...document.querySelectorAll('#telemetry dd')]
function readStats(names, values) {
  names.forEach((name, i) => {
    if (stats[i].textContent !== name) stats[i].textContent = name
    if (readings[i].textContent !== String(values[i])) readings[i].textContent = values[i]
  })
}
function showStats(t, row) {
  if (branch !== 'memory' || t >= 507) {
    readStats(['Left seal','Right seal','Broken sections'],[row[3]+'%',row[4]+'%',row[6]])
  } else if (t < 159.7) {
    readStats(['Until battle','Defenders','Gate'],[clock(Math.ceil(159.7-t)),'25','Shut'])
  } else {
    const [,first,second,third] = lineStrength.findLast(p => p[0] <= t)
    if (t < 465.7) readStats(['At the line','Opponents','Crews saved'],[first,second,third])
    else readStats(['Shield','Evacuated','First step'],[first+'%',second+'/7', t < 475 ? 'Soon' : third+'s'])
  }
}
function seek(seconds) {
  slider.value = seconds
  const t = slider.valueAsNumber
  let i = rows.findIndex(r => r[0] > t)
  if (i < 0) i = rows.length
  const a = rows[i-1], b = rows[i] || a
  const fraction = b === a ? 0 : (t-a[0])/(b[0]-a[0])
  const x = a[1]+fraction*(b[1]-a[1]), y = a[2]+fraction*(b[2]-a[2])
  get('#pin').setAttribute('transform', 'translate('+x+' '+y+')')
  const memory = branch === 'memory', outward = memory && i <= turn
  const tail = ' L'+x+' '+y
  get('#company-trail').setAttribute('d', memory ? path(rows.slice(0,Math.min(i,turn))) + (outward ? tail : '') : '')
  get('#track').setAttribute('d', outward ? '' : path(rows.slice(memory ? turn : 0,i)) + tail)
  if (outward !== get('#plot').classList.contains('outbound')) {
    get('#plot').classList.toggle('outbound',outward)
    get('#pin path').setAttribute('d',outward ? 'M0 -9L8 -5Q8 5 0 10Q-8 5 -8 -5Z' : 'M-8 -5 -3 -1 0 -8 3 -1 8 -5 6 5H-6Z')
  }
  get('#readout').textContent = clock(Math.round(t)) + ' / ' + clock(Math.round(+slider.max))
  showStats(t, a)
  get('#prev').disabled = t === 0
  get('#next').disabled = t >= +slider.max
  const stop = stops.filter(r => r[0] <= t).at(-1)
  if (stop === current) return
  current = stop
  labels.forEach((l,i) => l.setAttribute('aria-pressed', i === stop[1]))
  get('#terrain').textContent = labels[stop[1]].textContent + '  /  ' + clock(Math.round(stop[0]))
  get('#reach').textContent = stop[2]
  get('#description').textContent = stop[3]
}
function setRoute(name,time) {
  stopReplay()
  branch = name
  rows = journeys[name]
  stops = chaptersByRoute[name]
  const ford = name === 'river', memory = name === 'memory'
  const opposite = ford ? journeys.city : journeys.river
  slider.max = rows.at(-1)[0]
  const march = memory ? rows.slice(turn) : rows
  for (const id of ['#edge','#future']) get(id).setAttribute('d', path(march))
  get('#other').setAttribute('d', memory ? '' : path(opposite.filter(p => p[0] >= (ford?135:165) && p[0] <= (ford?316:365))))
  get('#finish').setAttribute('d', ford ? 'M508 369 L525 334' : '')
  get('#party').textContent = memory ? '25 raiders · The Blue Scarf' : ford ? '50 raiders · Earlier film' : '10 raiders · Earlier playtest'
  get('#jump').hidden = name === 'city'
  get('#jump').textContent = ford ? 'Watch in the earlier film ↗' : 'Watch in The Blue Scarf ↗'
  labels[0].textContent = memory ? 'Royal pass' : 'High Barrows'
  labels[3].hidden = memory
  get('#company-key').textContent = memory ? 'Defenders' : 'Other route'
  get('#company-key').classList.toggle('company', memory)
  get('#context').textContent = memory ? 'Drag the time slider or choose a landmark. The blue shield tracks the company until the King appears.' : ford ? 'Select a landmark or drag the slider to move the King.' : 'The city loss has a route recording only. The other two runs have film.'
  tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.trace === name))
  seek(time)
}
function stopReplay() {
  cancelAnimationFrame(frame)
  frame = 0
  get('#play').textContent = 'Play march'
}
function tick(now) {
  replayTime += Math.min(0.1, (now-previous)/1000)*16
  seek(replayTime)
  previous = now
  if (slider.valueAsNumber >= +slider.max) stopReplay()
  else frame = requestAnimationFrame(tick)
}
tabs.forEach(b => b.onclick = () => {
  if (b.dataset.trace === branch) return
  const nextBranch = b.dataset.trace
  const landmark = current[1]
  const paired = landmark === 3 || landmark === 4 ? (nextBranch === 'river' ? 3 : 4) : landmark
  const column = {river:3, city:4, memory:5}[nextBranch]
  setRoute(nextBranch, places[paired][column])
})
get('#play').onclick = () => {
  if (frame) return stopReplay()
  film.pause()
  memoryFilm.pause()
  if (slider.valueAsNumber >= +slider.max) seek(0)
  replayTime = slider.valueAsNumber
  previous = performance.now()
  get('#play').textContent = 'Pause'
  frame = requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopReplay() })
get('#jump').onclick = () => (branch === 'memory' ? watchMemory : watch)(slider.valueAsNumber)
get('#prev').onclick = () => { stopReplay(); seek(stops.filter(r => r[0] < slider.valueAsNumber).at(-1)?.[0] ?? 0) }
get('#next').onclick = () => { stopReplay(); seek(stops.find(r => r[0] > slider.valueAsNumber)?.[0] ?? +slider.max) }
get('#shortcuts').onchange = e => get('#sides').setAttribute('visibility', e.target.checked ? 'visible' : 'hidden')
slider.oninput = () => { stopReplay(); seek(slider.valueAsNumber) }
setRoute('memory',586.4)
