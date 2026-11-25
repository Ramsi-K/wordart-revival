// The six menus, from one table (R2). Items name actions from actions.ts.
import { EFFECT_GROUPS } from '../controls/effectGroups';
import { STARTER_FONTS } from '../../fonts/catalog';
export type MenuItem = { action: string } | 'separator';
export type Menu = { id: string; label: string; items: readonly MenuItem[] };
const a = (action: string): MenuItem => ({ action });
export const MENUS: readonly Menu[] = [
  {
    id: 'file', label: 'File',
    items: [
      a('file.new'), a('file.open'), a('file.save'), a('file.saveAs'), 'separator',
      a('file.share'), a('file.download'), a('file.sticker'),
    ],
  },
  {
    id: 'edit', label: 'Edit',
    items: [a('edit.undo'), a('edit.redo'), 'separator', a('edit.text'), a('edit.resetEffect'), a('edit.resetAll')],
  },
  {
    id: 'view', label: 'View',
    items: [
      a('view.zoomIn'), a('view.zoomOut'), a('view.fit'), 'separator',
      a('view.original'), a('view.alphabet'), a('view.status'),
    ],
  },
  {
    id: 'font', label: 'Font',
    // "Choose starter font" is the group of starter fonts below; the checked one is in use.
    items: [...STARTER_FONTS.map((f) => a('font.choose.' + f.id)), 'separator', a('font.name'), a('font.info')],
  },
  {
    id: 'effects', label: 'Effects',
    items: [...EFFECT_GROUPS.map((e) => a('effects.' + e.id)), 'separator', a('effects.surprise'), a('sticker.surprise'), a('sticker.reset')],
  },
  {
    id: 'help', label: 'Help',
    items: [a('help.how'), a('help.install'), a('help.shortcuts'), 'separator', a('help.itch'), a('help.about')],
  },
];
