// Development only: draws one vector original at a time for scripts/paint.py. Not part of the build.
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Avatar } from './art/vector/Avatars';
import { Picture, PICTURE_IDS } from './art/vector/Pictures';
import { Scene, type SceneId } from './art/vector/Scenes';
import { Village } from './art/vector/Village';
import { Wreath } from './art/vector/Wreath';
import { AVATARS } from './data/avatars';
import type { Team } from './online/logic';
const root = createRoot(document.getElementById('r')!);
document.head.insertAdjacentHTML('beforeend', '<style>html,body{margin:0;background:transparent}#r{position:fixed;inset:0}svg{width:100%;height:100%;display:block}*{animation:none!important}</style>');
Object.assign(window, { ids: { pic: PICTURE_IDS, av: AVATARS.map(a => a.id) }, show: (kind: string, id: string, hide = 0) => flushSync(() => root.render(<>{hide > 0 && <style>{`:is(.scene, .village) > :nth-child(n+2):nth-child(-n+${hide + 1}){visibility:hidden}`}</style>}
  {kind === 'scene' ? <Scene id={id as SceneId} /> : kind === 'pic' ? <Picture id={id} /> : kind === 'av' ? <Avatar id={id} /> : kind === 'wreath' ? <Wreath /> : <Village team={id.split('-')[0] as Team} level={Number(id.split('-')[1])} />}</>)) });
