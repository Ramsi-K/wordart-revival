# abrilfatface: 160 styles, 76 characters

| failure | caps | lower | digits | punct |
|---|---|---|---|---|
| hole outside its letter | 66 | 72 | 64 | 63 |
| stroke turned inside out | 4 | 4 | 4 | 6 |
| letter almost gone (<15% of its ink) | 24 | 21 | 20 | 21 |
| letter vanished | 12 | 15 | 13 | 25 |

(numbers are how many of the styles hit that failure in that group)

## hole outside its letter
- caps: rough 20: P | rough 40: DOPR | pixel 40: BDPR | pixel 80: BDOPQR | pixel 120: BDOPQR | thickness diagonal 200: A | thickness inner 200: A | wave 120 long: ADOPR | surprise 1: AD | surprise 3: BDPR | surprise 5: A | surprise 6: A | surprise 7: BDOPQR | surprise 11: BDPR | ... 52 more
- lower: rough 20: ad | rough 40: adego | pixel 40: degoq | pixel 80: bdegopq | pixel 120: bdeopq | thickness horizontal 200: g | thickness curves 200: ag | thickness bottom 200: g | thickness inner 200: e | wave 120 long: abdegopq | surprise 3: egoq | surprise 4: a | surprise 5: g | surprise 7: degopq | ... 58 more
- digits: rough 20: 9 | rough 40: 49 | pixel 80: 04689 | pixel 120: 089 | thickness inner 200: 4 | wave 120 long: 4689 | surprise 4: 8 | surprise 5: 4 | surprise 7: 0489 | surprise 9: 489 | surprise 11: 0 | surprise 16: 6 | surprise 18: 689 | surprise 24: 3 | ... 50 more
- punct: rough 20: @ | rough 40: &@ | pixel 80: &@# | pixel 120: &@# | thickness diagonal 200: @ | thickness curves 200: & | wave 120 long: &@# | surprise 3: @ | surprise 4: & | surprise 7: &@# | surprise 9: &# | surprise 16: @ | surprise 18: &@ | surprise 24: ,;(@ | ... 49 more

## stroke turned inside out
- caps: thickness curves 200: BBDPR | thickness bottom 200: AB | thickness top 200: ABPR | thickness inner 200: DOQ
- lower: thickness vertical 200: abdegpq | thickness curves 200: bdpq | thickness bottom 200: d | thickness inner 200: bdopq
- digits: thickness curves 200: 0689 | thickness bottom 200: 468 | thickness top 200: 48 | thickness inner 200: 0689
- punct: thickness horizontal 200: # | thickness diagonal 200: # | thickness curves 200: @ | thickness bottom 200: &@ | thickness top 200: & | thickness inner 200: @

## letter almost gone (<15% of its ink)
- caps: random 1: BDFHIKMNOPRTVWY | random 10: HIZ | random 12: INZ | random 13: IKLTVXYZ | random 14: F | random 15: DOPSZ | random 17: CDIKLMP | random 25: JR | random 28: R | random 29: ABDEFGHIJKLMNOPQRSTUVWXYZ | random 30: BDO | random 31: Q | random 35: BCDGIOPQR | random 38: ABDFGHIJKOPQRUVWYZ | ... 10 more
- lower: random 1: fhiklmnrt | random 12: fi | random 13: fhijklty | random 15: loz | random 17: bdfhklnqz | random 25: b | random 29: abcdefghijklmnpqstuvwyz | random 30: bdloq | random 35: ahkmnopqrtx | random 38: abdefghjklopqz | random 39: bd | random 42: hop | random 43: bd | random 45: hio | ... 7 more
- digits: random 1: 0168 | random 10: 1 | random 12: 7 | random 13: 17 | random 15: 019 | random 16: 7 | random 17: 0 | random 21: 4 | random 29: 01245679 | random 30: 0 | random 35: 167 | random 38: 014689 | random 39: 0 | random 45: 8 | ... 6 more
- punct: shape triangle: '" | shape funnel: ., | random 1: .() | random 13: .,'"() | random 14: .: | random 15: () | random 16: .:!" | random 17: : | random 25: @ | random 28: # | random 29: ,;!?"()&@# | random 32: ! | random 35: ?(& | random 36: .:() | ... 7 more

## letter vanished
- caps: random 1: ACEGJLQSUXZ | random 7: S | random 12: AEFHKLTXY | random 14: BCDEGJOPQRSTUZ | random 21: AKMNVWXYZ | random 25: AEFHIKLMNPTUVWXYZ | random 29: C | random 31: ABCEFGHIJKLMNPRSTUVWXYZ | random 39: ABCFNPSTXYZ | random 43: CGOQS | random 45: ABCEGJKLMNPRSTUVXZ | random 53: BFIMOQTUZ
- lower: random 1: abcdegjopqsuvwxyz | random 12: knrvwxyz | random 14: abcdefghjmnopqrstuyz | random 21: ekvwxyz | random 25: fhiklmnpqrtuvwxyz | random 29: o | random 31: abcdefghijklmnpqrstuvwxyz | random 35: z | random 39: aefgo | random 42: e | random 43: acegos | random 45: abcdegjkmnpqrstuvwxyz | random 49: a | random 51: l | ... 1 more
- digits: random 1: 23459 | random 12: 14 | random 14: 02356789 | random 21: 7 | random 25: 147 | random 29: 38 | random 31: 123456789 | random 39: 2356789 | random 43: 0235689 | random 45: 23459 | random 49: 8 | random 51: 1 | random 53: 57
- punct: surprise 6: - | random 1: ,;-&@# | random 3: - | random 7: ! | random 12: -# | random 14: ,;!?()&@ | random 16: ' | random 17: . | random 20: - | random 21: !'"-# | random 25: -# | random 28: '" | random 29: .: | random 31: ,;!?'"-()&@# | ... 11 more

## timing
- all styles: 96.4 s with 76 characters vs 39.2 s with A-Z (x2.46)
- random 44: 5734 ms (caps only 1994 ms)
- random 9: 3722 ms (caps only 1511 ms)
- random 50: 3656 ms (caps only 1483 ms)
- random 19: 3253 ms (caps only 1270 ms)
- random 15: 2620 ms (caps only 942 ms)
- random 7: 2602 ms (caps only 1176 ms)

## kerning
- AV: starter -144 exported 0
- To: starter -60 exported 0
- Ty: starter -20 exported 0
- Wa: starter -90 exported 0
- Te: starter -60 exported 0
- Yo: starter -95 exported 0
- LT: starter -80 exported 0
- P.: starter -110 exported 0
- r.: starter -80 exported 0
- y,: starter -70 exported 0
- av: starter -60 exported 0
- ov: starter -25 exported 0
