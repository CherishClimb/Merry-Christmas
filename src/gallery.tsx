// Development-only contact sheet for checking artwork. Not part of the build.
import { createRoot } from 'react-dom/client';
import { Unicorn, type Mood } from './art/Unicorn';
import { Avatar } from './art/Avatars';
import { Picture, PICTURE_IDS } from './art/Pictures';
import { AVATARS } from './data/avatars';
import { Scene, type SceneId } from './art/Scenes';
const moods: Mood[] = ['waiting', 'excited', 'curious', 'thinking', 'surprised', 'celebrating', 'laughing', 'sleepy'];
const scenes: SceneId[] = ['village', 'cottage', 'tower', 'library', 'forest', 'workshop', 'living', 'castle', 'stage'];
const one = new URLSearchParams(location.search).get('s') as SceneId | null;
createRoot(document.getElementById('r')!).render(one ? <div style={{ position: 'fixed', inset: 0 }}><style>{'svg{width:100%;height:100%}'}</style><Scene id={one} /></div> : <div style={{ background: '#2a3a78', padding: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
  {moods.map(m => <div key={m} style={{ width: 140 }}><Unicorn mood={m} /></div>)}
  {AVATARS.map(a => <div key={a.id} style={{ width: 146 }}><Avatar id={a.id} /></div>)}
  {PICTURE_IDS.map(a => <div key={a} style={{ width: 112, color: '#fff', font: '11px sans-serif' }}><Picture id={a} />{a}</div>)}
</div>);
if (!one) void scenes;
