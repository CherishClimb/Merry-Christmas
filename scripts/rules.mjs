// Writes database.rules.json (Realtime Database rules have no functions, so shared conditions are expanded here).
// Usage: node scripts/rules.mjs
import fs from 'node:fs';
const room = `root.child('rooms/' + $room)`, live = `${room}.child('meta/expires').val() > now`, signed = 'auth != null';
const owns = unit => `${room}.child('units/' + ${unit} + '/uid').val() === auth.uid`;
const host = `(${room}.child('meta/host').exists() && ${owns(`${room}.child('meta/host').val()`)})`, owner = `(${room}.child('meta/owner').exists() && ${owns(`${room}.child('meta/owner').val()`)})`;
const away = unit => `(${room}.child('presence/' + ${unit} + '/on').val() !== true || ${room}.child('presence/' + ${unit} + '/at').val() < now - 10000)`;
const during = phase => `${room}.child('game/phase').val() === '${phase}' && ${room}.child('game/seq').val() === $seq && !${room}.child('game/paused').exists() && now >= ${room}.child('game/starts').val() - 400 && now <= ${room}.child('game/ends').val() + 1200`;
const no = { '.validate': false }, text = (a, b) => ({ '.validate': `newData.isString() && newData.val().length >= ${a} && newData.val().length <= ${b}` });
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
      name: text(1, 14), avatar, team: { '.validate': 'newData.isString() && newData.val().matches(/^(snow|star)$/)' }, ready: { '.validate': 'newData.isBoolean()' }, n: { '.validate': 'newData.isNumber()' }, speaker: { '.validate': 'newData.isNumber()' }, captain: { '.validate': 'newData.isNumber()' },
      child: { '.validate': `newData.hasChildren(['name', 'avatar'])`, name: text(1, 14), avatar, age: { '.validate': 'newData.isString() && newData.val().matches(/^(little|explorer|family)$/)' }, $other: no },
      $other: no,
    } },
    presence: { '.read': signed, $unit: { '.write': `${signed} && ${owns('$unit')}`, on: { '.validate': 'newData.isBoolean()' }, at: { '.validate': 'newData.val() === now' }, $other: no } },
    game: { '.read': `${signed} && ${live}`, '.write': `${signed} && ${live} && ${host}`, '.validate': `newData.hasChildren(['phase', 'settings'])` },
    // Upcoming questions and correct answers.
    secret: { '.read': `${signed} && ${host}`, '.write': `${signed} && ${live} && ${host}` },
    answers: once('ask', 'newData.isString() && newData.val().length > 0 && newData.val().length < 80'),
    votes: once('vote', `newData.isString() && ${room}.child('units/' + newData.val() + '/team').val() !== ${room}.child('units/' + $unit + '/team').val() && ${room}.child('done/' + $seq + '/' + newData.val()).val() === 'yes'`),
    done: flag('answers'), voted: flag('votes'),
    $other: no,
  } },
  // Rooms are filed under the day they expire. Only days that are over can be read, so any player can clear them away and codes of live rooms can never be listed.
  expiry: { $day: { '.read': `${signed} && $day < '' + ((now - now % 86400000) / 86400000)`, $room: { '.write': `${signed} && ((!data.exists() && newData.val() === true && ${room}.child('meta/day').val() === $day) || (!newData.exists() && !${room}.exists()))` } } },
} };
fs.writeFileSync('database.rules.json', JSON.stringify(rules, null, 2) + '\n'); console.log('database.rules.json written');
