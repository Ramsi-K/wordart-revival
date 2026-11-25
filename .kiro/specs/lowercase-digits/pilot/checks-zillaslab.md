# zillaslab: 160 styles, 76 characters

| failure | caps | lower | digits | punct |
|---|---|---|---|---|
| hole outside its letter | 54 | 55 | 55 | 55 |
| letter vanished | 14 | 13 | 13 | 22 |
| stroke turned inside out | 4 | 1 | 5 | 4 |
| letter almost gone (<15% of its ink) | 14 | 14 | 14 | 13 |

(numbers are how many of the styles hit that failure in that group)

## hole outside its letter
- caps: pixel 80: BOPQR | pixel 120: ABDOPQR | thickness inner 200: A | wave 120 long: BDOPQR | surprise 4: B | surprise 7: B | surprise 24: MW | surprise 25: B | surprise 26: A | random 1: ABCDEGJKLMOPQSUXZ | random 3: ABDGKNOPQRVXZ | random 4: AKMNQRVWXYZ | random 5: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 6: ABDOPQR | ... 40 more
- lower: rough 40: ae | pixel 80: abdegopq | pixel 120: abeop | thickness curves 200: e | thickness inner 200: ae | wave 120 long: abdegopq | surprise 7: oq | surprise 9: ab | surprise 24: abegkmnx | random 1: abcdeghijklmnopqrstuvwxyz | random 3: abcdegkmopqvwxy | random 4: aegkvwxyz | random 5: abcdefghijklmopqrstuvxy | random 6: abdegoq | ... 41 more
- digits: pixel 80: 0689 | pixel 120: 04689 | thickness bottom 200: 9 | thickness inner 200: 4 | wave 120 long: 0468 | surprise 6: 4 | surprise 7: 06 | surprise 17: 6 | surprise 24: 9 | random 1: 012345689 | random 3: 0456789 | random 4: 679 | random 5: 0123456789 | random 6: 0689 | ... 41 more
- punct: pixel 80: &@# | pixel 120: &@# | thickness bottom 200: & | thickness inner 200: &@ | wave 120 long: &@ | surprise 7: &@# | surprise 9: & | surprise 26: & | random 1: -()&@# | random 3: &@# | random 4: &@# | random 5: .,;:!?'"()&@# | random 6: @# | random 7: .,;:!?'"-)&@# | ... 41 more

## letter vanished
- caps: random 1: ABCDEGJKLMOQSUXZ | random 7: S | random 12: ABEFHIJKLMNPRTUVWXYZ | random 14: BCDEFGJKLNOPQRSUWXY | random 21: AKMNRVWXYZ | random 25: ABEFGHIJKLMNPRTUVWXYZ | random 29: DO | random 31: ABCEFGHIJKLMNPRSTUVWXYZ | random 35: CG | random 39: ABCDEFGJKNOPQRSTUVWXYZ | random 43: CGOQS | random 45: ABCEFGHIJKLMNPRSTUVWXZ | random 49: HI | random 53: CEFHIJOPRSTVWZ
- lower: random 1: abcdeghijklmnopqrstuvwxyz | random 12: efhijklmnrtuvwxyz | random 14: abcdefghijmnopqrstu | random 21: dkovwxyz | random 25: defhijklmnopqrtuvwxyz | random 29: ces | random 31: abcdefghjklmnpqrstuvwxyz | random 35: o | random 39: abdefgopq | random 43: abcdegopqs | random 45: abcdeghijklmnpqrstuvwxyz | random 49: al | random 53: aceilnors
- digits: random 1: 012345689 | random 12: 12457 | random 14: 012356789 | random 21: 478 | random 25: 12457 | random 29: 05 | random 31: 123456789 | random 35: 46 | random 39: 046789 | random 43: 0235689 | random 45: 12345789 | random 49: 18 | random 53: 236
- punct: pixel 80: - | pixel 120: :!'- | random 1: -()&@# | random 7: .? | random 12: .,;:!'"-# | random 14: ?'"-()&@# | random 20: - | random 21: ,;# | random 25: .,;:!'"-&# | random 27: , | random 28: '& | random 29: .,:'- | random 31: ?'"-()&@# | random 35: '"- | ... 8 more

## stroke turned inside out
- caps: thickness horizontal 200: A | thickness diagonal 200: A | thickness top 200: B | thickness inner 200: DQ
- lower: thickness curves 200: abdgpq
- digits: thickness horizontal 200: 4 | thickness curves 200: 0 | thickness bottom 200: 4 | thickness top 200: 8 | thickness inner 200: 0
- punct: thickness horizontal 200: # | thickness diagonal 200: # | thickness curves 200: @ | thickness top 200: &

## letter almost gone (<15% of its ink)
- caps: random 1: FHINPRTVWY | random 10: EF | random 14: AHITVZ | random 17: L | random 21: B | random 28: PR | random 29: ABCEFGHKLMNPQRSTUVWXYZ | random 32: ACEFGHIJKLMNSTUVWXYZ | random 35: OQ | random 39: HI | random 45: Y | random 50: OSU | random 53: ABLMNQUXY | random 57: CEFGHIJKLMNSTUVWXYZ
- lower: random 1: f | random 12: p | random 14: klvxyz | random 17: q | random 21: aefr | random 29: bdfgijklmnoqruwz | random 31: io | random 32: cijls | random 35: cesw | random 39: l | random 45: f | random 49: d | random 53: bhkmpqx | random 57: cfhijklmnrstuvwxyz
- digits: random 1: 7 | random 10: 14 | random 14: 4 | random 17: 8 | random 21: 69 | random 25: 8 | random 28: 8 | random 29: 123689 | random 32: 12357 | random 35: 0 | random 50: 3 | random 53: 0458 | random 57: 12357 | random 60: 7
- punct: shape funnel: ., | shape diamond: , | shape heart: , | random 13: ., | random 14: ,; | random 21: & | random 29: ;&@ | random 32: .,;:!?'"-() | random 35: ? | random 51: !) | random 53: & | random 57: .,;:!?'"-()@ | random 59: .

## timing
- all styles: 104.5 s with 76 characters vs 43.4 s with A-Z (x2.41)
- random 44: 5778 ms (caps only 1871 ms)
- random 50: 4107 ms (caps only 1597 ms)
- random 9: 3985 ms (caps only 1702 ms)
- random 19: 3523 ms (caps only 1391 ms)
- random 47: 3030 ms (caps only 1340 ms)
- random 16: 2833 ms (caps only 1199 ms)

## kerning
- AV: starter -68 exported 0
- To: starter -64 exported 0
- Ty: starter -21 exported 0
- Wa: starter -44 exported 0
- Te: starter -64 exported 0
- Yo: starter -77 exported 0
- LT: starter -55 exported 0
- P.: starter -80 exported 0
- r.: starter -33 exported 0
- y,: starter -51 exported 0
- av: starter -21 exported 0
- ov: starter -16 exported 0
