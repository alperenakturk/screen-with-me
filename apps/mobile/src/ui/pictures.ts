// Made by scripts/pictures.mjs. Do not edit by hand.
import type { Avatar } from '@swm/shared/protocol';
import type { ThemeId } from '@swm/shared/themes';

export const avatars: Record<Avatar, number> = {
  alien: require('../../assets/avatars/alien.webp'),
  armadillo: require('../../assets/avatars/armadillo.webp'),
  astronaut: require('../../assets/avatars/astronaut.webp'),
  captain: require('../../assets/avatars/captain.webp'),
  chef: require('../../assets/avatars/chef.webp'),
  conductor: require('../../assets/avatars/conductor.webp'),
  cowboy: require('../../assets/avatars/cowboy.webp'),
  detective: require('../../assets/avatars/detective.webp'),
  director: require('../../assets/avatars/director.webp'),
  diva: require('../../assets/avatars/diva.webp'),
  driver: require('../../assets/avatars/driver.webp'),
  dwarf: require('../../assets/avatars/dwarf.webp'),
  elf: require('../../assets/avatars/elf.webp'),
  explorer: require('../../assets/avatars/explorer.webp'),
  fairy: require('../../assets/avatars/fairy.webp'),
  ghost: require('../../assets/avatars/ghost.webp'),
  hero: require('../../assets/avatars/hero.webp'),
  horseman: require('../../assets/avatars/horseman.webp'),
  inventor: require('../../assets/avatars/inventor.webp'),
  janissary: require('../../assets/avatars/janissary.webp'),
  ninja: require('../../assets/avatars/ninja.webp'),
  pirate: require('../../assets/avatars/pirate.webp'),
  robot: require('../../assets/avatars/robot.webp'),
  rocker: require('../../assets/avatars/rocker.webp'),
  samurai: require('../../assets/avatars/samurai.webp'),
  sorceress: require('../../assets/avatars/sorceress.webp'),
  spy: require('../../assets/avatars/spy.webp'),
  vampire: require('../../assets/avatars/vampire.webp'),
  veiled: require('../../assets/avatars/veiled.webp'),
  warrior: require('../../assets/avatars/warrior.webp'),
  wizard: require('../../assets/avatars/wizard.webp'),
};

export const stub = {
  happy: require('../../assets/stub/happy.webp'),
  waiting: require('../../assets/stub/waiting.webp'),
  sorry: require('../../assets/stub/sorry.webp'),
};

/** Dressed for a look of the website. */
export const dressed: Record<ThemeId, number> = {
  acikhava: require('../../assets/stub/looks/acikhava.webp'),
  binbirgece: require('../../assets/stub/looks/binbirgece.webp'),
  gece: require('../../assets/stub/looks/gece.webp'),
  gunbatimi: require('../../assets/stub/looks/gunbatimi.webp'),
  lokum: require('../../assets/stub/looks/lokum.webp'),
  matinee: require('../../assets/stub/looks/matinee.webp'),
  neon: require('../../assets/stub/looks/neon.webp'),
  okyanus: require('../../assets/stub/looks/okyanus.webp'),
  sinema: require('../../assets/stub/looks/sinema.webp'),
  tren: require('../../assets/stub/looks/tren.webp'),
};
