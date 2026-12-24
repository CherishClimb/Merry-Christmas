// Writes database.rules.json (Realtime Database rules have no functions, so shared conditions are expanded here).
// Usage: node scripts/rules.mjs
import fs from 'node:fs';
const room = `root.child('rooms/' + $room)`, live = `${room}.child('meta/expires').val() > now`, signed = 'auth != null';
const owns = unit => `${room}.child('units/' + ${unit} + '/uid').val() === auth.uid`;
const host = `(${room}.child('meta/host').exists() && ${owns(`${room}.child('meta/host').val()`)})`, owner = `(${room}.child('meta/owner').exists() && ${owns(`${room}.child('meta/owner').val()`)})`;
const away = unit => `(${room}.child('presence/' + ${unit} + '/on').val() !== true || ${room}.child('presence/' + ${unit} + '/at').val() < now - 10000)`;
const during = phase => `${room}.child('game/phase').val() === '${phase}' && ${room}.child('game/seq').val() === $seq && !${room}.child('game/paused').exists() && now >= ${room}.child('game/starts').val() - 400 && now <= ${room}.child('game/ends').val() + 1200`;
const no = { '.validate': false }, text = (a, b) => ({ '.validate': `newData.isString() && newData.val().length >= ${a} && newData.val().length <= ${b}` });
const deco = { '.validate': 'newData.isString() && newData.val().matches(/^(santa|antlers|elf)$/)' }, isTeam = '$team.matches(/^(snow|star)$/)', lobby = `${room}.child('game/phase').val() === 'lobby'`;
const avatar = { '.validate': 'newData.isString() && newData.val().matches(/^[a-z]{2,20}$/)' };
// One submission per unit per question, only while that question is open; readable by its author and the host only.
const once = (phase, valid) => ({ $seq: { '.read': `${signed} && ${host}`, $unit: { '.read': `${signed} && ${owns('$unit')}`, '.write': `${signed} && ${owns('$unit')} && !data.exists() && newData.exists() && ${during(phase)}`, '.validate': valid } } });
const flag = from => ({ '.read': signed, $seq: { $unit: { '.write': `${signed} && ${owns('$unit')} && !data.exists() && newData.exists() && newData.parent().parent().parent().child('${from}/' + $seq + '/' + $unit).exists()`, '.validate': `newData.isString() && newData.val().matches(/^(x|yes|no)$/)` } } });

const rules = { rules: { '.read': false, '.write': false,
  rooms: { $room: {
    '.write': `${signed} && data.exists() && !newData.exists() && (${host} || ${owner} || data.child('meta/expires').val() < now)`,
    '.validate': '$room.matches(/^[0-9]{6}$/)',
    meta: {
      '.read': signed,
      '.write': `${signed} && !${room}.exists() && newData.child('host').val() === auth.uid && newData.child('owner').val() === auth.uid`,
      '.validate': `newData.hasChildren(['host', 'owner', 'created', 'expires', 'day'])`,
      host: { '.write': `${signed} && data.exists() && newData.exists() && (${host} || ((${owner} || ${away('data.val()')}) && ${owns('newData.val()')}))`, '.validate': `newData.val() === auth.uid || ${room}.child('units/' + newData.val()).exists()` },
      owner: { '.write': `${signed} && data.exists() && newData.exists() && (${host} || ${owner})`, '.validate': `newData.val() === auth.uid || ${room}.child('units/' + newData.val()).exists()` },
      created: { '.validate': 'newData.val() === now || newData.val() === data.val()' },
      expires: { '.validate': 'newData.isNumber() && (newData.val() === data.val() || (newData.val() > now && newData.val() <= now + 86460000))' },
      // The day number of `expires`, as five digits.
      day: { '.validate': `newData.isString() && newData.val().matches(/^[0-9]{5}$/) && newData.val() === '' + ((newData.parent().child('expires').val() - newData.parent().child('expires').val() % 86400000) / 86400000)` },
      $other: no,
    },
    units: { '.read': `${signed} && ${live}`, $unit: {
      '.write': `${signed} && ${live} && ((!data.exists() && $unit === auth.uid && newData.child('uid').val() === auth.uid) || (data.child('uid').val() === auth.uid && (!newData.exists() || newData.child('uid').val() === auth.uid)) || (${host} && data.exists() && (!newData.exists() || newData.child('uid').val() === data.child('uid').val())))`,
      '.validate': `newData.hasChildren(['uid', 'name', 'avatar', 'team', 'n'])`,
      // The same person on a new phone may take their place back, but only while the old phone is away.
      uid: { '.write': `${signed} && ${live} && data.exists() && newData.val() === auth.uid && ${away('$unit')}`, '.validate': 'newData.isString()' },
      name: text(1, 14), avatar, deco, team: { '.validate': 'newData.isString() && newData.val().matches(/^(snow|star)$/)' }, ready: { '.validate': 'newData.isBoolean()' }, n: { '.validate': 'newData.isNumber()' }, speaker: { '.validate': 'newData.isNumber()' }, captain: { '.validate': 'newData.isNumber()' },
      child: { '.validate': `newData.hasChildren(['name', 'avatar'])`, name: text(1, 14), avatar, deco, age: { '.validate': 'newData.isString() && newData.val().matches(/^(little|explorer|family)$/)' }, $other: no },
      $other: no,
    } },
    // Anybody names their own village, but only before the game starts.
    villages: { '.read': `${signed} && ${live}`, $team: { '.write': `${signed} && ${live} && ${lobby} && (newData.exists() ? ${owns("newData.child('by').val()")} && ${room}.child('units/' + newData.child('by').val() + '/team').val() === $team : ${owns("data.child('by').val()")})`, '.validate': `${isTeam} && newData.hasChildren(['name', 'by'])`, name: text(1, 24), by: { '.validate': 'newData.isString()' }, $other: no } },
    // Tiny photos (160 x 160) of the adult (a) and child (c) on a phone. They live and die with the room.
    photos: { '.read': `${signed} && ${live}`, $unit: { $who: { '.write': `${signed} && ${live} && ((${owns('$unit')} && (${lobby} || !data.exists())) || (${host} && !newData.exists()))`, '.validate': `$who.matches(/^(a|c)$/) && newData.isString() && newData.val().length <= 24000 && newData.val().matches(/^data:image\\/jpeg;base64,[A-Za-z0-9+\\/]+=*$/)` } } },
    presence: { '.read': signed, $unit: { '.write': `${signed} && ${owns('$unit')}`, on: { '.validate': 'newData.isBoolean()' }, at: { '.validate': 'newData.val() === now' }, sound: { '.validate': 'newData.isBoolean()' }, $other: no } },
    game: { '.read': `${signed} && ${live}`, '.write': `${signed} && ${live} && ${host}`, '.validate': `newData.hasChildren(['phase', 'settings'])` },
    // Upcoming questions and correct answers.
    secret: { '.read': `${signed} && ${host}`, '.write': `${signed} && ${live} && ${host}` },
    answers: once('ask', 'newData.isString() && newData.val().length > 0 && newData.val().length < 80'),
    votes: once('vote', `newData.isString() && ${room}.child('units/' + newData.val() + '/team').val() !== ${room}.child('units/' + $unit + '/team').val() && ${room}.child('done/' + $seq + '/' + newData.val()).val() === 'yes'`),
    // Big screens announce themselves; they own nothing else in the room.
    screens: { '.read': signed, $uid: { '.write': `${signed} && ${live} && $uid === auth.uid`, '.validate': "newData.hasChildren(['on', 'at', 'sound'])", team: { '.validate': 'newData.isString() && newData.val().matches(/^(snow|star)$/)' }, sound: { '.validate': 'newData.isBoolean()' }, on: { '.validate': 'newData.isBoolean()' }, at: { '.validate': 'newData.val() === now' }, $other: no } },
    // The one device that plays sound in each village: a member's phone or a screen standing there claims it.
    audio: { '.read': `${signed} && ${live}`, $team: { '.write': `${signed} && ${live} && (${host} || (newData.exists() ? ((newData.val() === 's_' + auth.uid && ${room}.child('screens/' + auth.uid + '/team').val() === $team) || (newData.val().beginsWith('u_') && ${owns("newData.val().replace('u_', '')")} && ${room}.child('units/' + newData.val().replace('u_', '') + '/team').val() === $team)) : data.val() === 's_' + auth.uid))`, '.validate': `${isTeam} && newData.isString() && newData.val().length < 60` } },
    // Two extra replays per village and question, asked for by a member while the question is open.
    replay: { $seq: { '.read': signed, $team: { $n: { '.write': `${signed} && !data.exists() && newData.exists() && ${owns('newData.val()')} && ${room}.child('units/' + newData.val() + '/team').val() === $team && ${during('ask')}`, '.validate': "$n === '1' || ($n === '2' && newData.parent().child('1').exists())" } } } },
    done: flag('answers'), voted: flag('votes'),
    $other: no,
  } },
  // Rooms are filed under the day they expire. Only days that are over can be read, so any player can clear them away and codes of live rooms can never be listed.
  expiry: { $day: { '.read': `${signed} && $day < '' + ((now - now % 86400000) / 86400000)`, $room: { '.write': `${signed} && ((!data.exists() && newData.val() === true && ${room}.child('meta/day').val() === $day) || (!newData.exists() && !${room}.exists()))` } } },
} };
fs.writeFileSync('database.rules.json', JSON.stringify(rules, null, 2) + '\n'); console.log('database.rules.json written');
