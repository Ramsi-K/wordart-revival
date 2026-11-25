# poppins: 160 styles, 76 characters

| failure | caps | lower | digits | punct |
|---|---|---|---|---|
| hole outside its letter | 53 | 51 | 55 | 51 |
| stroke turned inside out | 2 | 2 | 3 | 4 |
| letter almost gone (<15% of its ink) | 21 | 21 | 15 | 18 |
| letter vanished | 16 | 14 | 12 | 22 |

(numbers are how many of the styles hit that failure in that group)

## hole outside its letter
- caps: pixel 80: BDPR | pixel 110: BDOPQR | thickness diagonal 200: A | thickness inner 200: A | wave 120 long: BDPR | surprise 7: B | surprise 26: A | random 1: ABCDGJLOQSUVWZ | random 3: ABDEFNOPQRVXY | random 4: AKMNQRVWXYZ | random 5: ABCDEFGHIJKLMNPQRSTUVWXYZ | random 6: ABDGOPQR | random 7: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 9: A | ... 39 more
- lower: pixel 80: bdp | pixel 110: abdegopq | thickness curves 200: e | wave 120 long: bep | random 1: abcdegjopqsuvwyz | random 3: abcdefgmopqvwxy | random 4: kvwxyz | random 5: abcdefghijklmnopqrstuvwxyz | random 6: abdegopq | random 7: abcdefghijklmnopqrstuvwxyz | random 9: begjs | random 10: abcdefghijklmnopqrstuvwxyz | random 11: abcdefghijklmnopqrstuxyz | random 12: abcdefghijklmnpqrstuvwxyz | ... 37 more
- digits: pixel 80: 689 | pixel 110: 0689 | thickness bottom 200: 9 | thickness top 200: 6 | thickness inner 200: 4 | wave 120 long: 68 | surprise 1: 4 | surprise 6: 4 | surprise 26: 4 | random 1: 0234568 | random 3: 0345689 | random 4: 47 | random 5: 0123456789 | random 6: 0689 | ... 41 more
- punct: pixel 80: @ | pixel 110: @# | wave 120 long: &@ | surprise 7: @ | surprise 26: & | random 1: ,;&@# | random 3: ,()&@# | random 4: ,;@# | random 5: .,;:!?"()&@# | random 6: &@# | random 7: .,;:!?'"-()&@# | random 9: ()@# | random 10: .,;:!?'"-()&@# | random 11: .,;:!?'"-()&@# | ... 37 more

## stroke turned inside out
- caps: thickness top 200: A | thickness inner 200: D
- lower: thickness curves 200: abdgopq | thickness inner 200: abdgopq
- digits: thickness curves 200: 0 | thickness top 200: 4 | thickness inner 200: 0
- punct: thickness horizontal 200: # | thickness diagonal 200: # | thickness curves 200: & | thickness bottom 200: &

## letter almost gone (<15% of its ink)
- caps: random 1: AIKMN | random 10: EFHLT | random 14: AEKMNVWXYZ | random 15: AMNU | random 17: LR | random 21: R | random 25: KM | random 27: WX | random 29: ABCDEFGHIKLMNOPQRSTUVWXYZ | random 31: AHPR | random 32: CEFGHIJKLMNSTUVWXYZ | random 35: BCDLOPSY | random 36: CS | random 38: BDP | ... 7 more
- lower: random 1: ikmntx | random 10: l | random 14: ijkvwxyz | random 15: y | random 25: kmv | random 27: xy | random 29: abcdefghijklmnopqrstuwxyz | random 31: abd | random 32: cfijklstvwyz | random 35: abefhoqw | random 36: cs | random 39: p | random 41: vwy | random 42: b | ... 7 more
- digits: random 1: 4 | random 14: 4 | random 21: 1 | random 28: 9 | random 29: 012346789 | random 31: 4 | random 32: 12357 | random 35: 036 | random 36: 23 | random 38: 8 | random 45: 8 | random 50: 035689 | random 53: 2478 | random 57: 12357 | ... 1 more
- punct: shape triangle: '" | shape funnel: ., | shape diamond: ,'" | random 1: ;# | random 13: .,'" | random 14: ,!'# | random 16: '"- | random 20: : | random 25: ) | random 29: ,;:?"()&@# | random 32: .,;:!?'"-()@ | random 35: ?)@# | random 36: .:() | random 41: , | ... 4 more

## letter vanished
- caps: random 1: BCDEGJLOQSUVWZ | random 6: G | random 10: I | random 12: EFHLTZ | random 14: BCDFGHIJLOPQRSTU | random 21: AKMNVWXYZ | random 25: ABEFHIJLNPRTUYZ | random 27: V | random 29: J | random 31: BCEFGIJKLMNSTUVWXYZ | random 39: ABCFGOPRSTZ | random 43: CDGJOQSU | random 45: ACEGJKLMNPRSUVWZ | random 49: IJ | ... 2 more
- lower: random 1: abcdegjopqsuvwyz | random 12: eftz | random 14: abcdefghlmnopqrstu | random 21: kvwxyz | random 25: efijlrtz | random 27: vw | random 31: cefghjklmnpqrstuvwxyz | random 35: cru | random 39: abdefo | random 43: abcdeghmnopqsu | random 45: abcdegjkmnpqrstuvwxyz | random 49: eil | random 51: flu | random 53: efijklmnstvxz
- digits: random 1: 0235689 | random 12: 257 | random 14: 012356789 | random 21: 47 | random 25: 12457 | random 29: 5 | random 31: 12356789 | random 39: 023456789 | random 43: 0235689 | random 45: 23459 | random 51: 1 | random 53: 03569
- punct: random 1: ,()&@ | random 3: ., | random 7: . | random 12: ,'"-# | random 14: ?"()&@ | random 20: .- | random 21: ,;&# | random 25: .,;!'"-# | random 27: , | random 28: '" | random 29: .! | random 31: ,;?()&@# | random 35: ;' | random 39: ?()&@# | ... 8 more

## timing
- all styles: 81.0 s with 76 characters vs 28.5 s with A-Z (x2.85)
- random 44: 4984 ms (caps only 1632 ms)
- random 50: 3191 ms (caps only 1110 ms)
- random 9: 2853 ms (caps only 1010 ms)
- random 19: 2658 ms (caps only 901 ms)
- random 47: 2171 ms (caps only 780 ms)
- random 10: 2096 ms (caps only 617 ms)

## kerning
- AV: starter 0 exported 0
- To: starter 0 exported 0
- Ty: starter 0 exported 0
- Wa: starter 0 exported 0
- Te: starter 0 exported 0
- Yo: starter 0 exported 0
- LT: starter 0 exported 0
- P.: starter 0 exported 0
- r.: starter 0 exported 0
- y,: starter 0 exported 0
- av: starter 0 exported 0
- ov: starter 0 exported 0
