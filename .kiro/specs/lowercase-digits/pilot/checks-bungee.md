# bungee: 160 styles, 76 characters

| failure | caps | lower | digits | punct |
|---|---|---|---|---|
| stroke turned inside out | 6 | 6 | 2 | 4 |
| hole outside its letter | 45 | 45 | 45 | 49 |
| letter almost gone (<15% of its ink) | 25 | 26 | 21 | 23 |
| letter vanished | 7 | 7 | 5 | 12 |

(numbers are how many of the styles hit that failure in that group)

## stroke turned inside out
- caps: thickness horizontal 200: ABBPR | thickness vertical 200: BBDOPQR | thickness diagonal 200: A | thickness curves 200: APR | thickness bottom 200: B | thickness inner 200: DOQ
- lower: thickness horizontal 200: abbpr | thickness vertical 200: bbdopqr | thickness diagonal 200: a | thickness curves 200: apr | thickness bottom 200: b | thickness inner 200: doq
- digits: thickness vertical 200: 0689 | thickness inner 200: 0
- punct: thickness horizontal 200: @# | thickness vertical 200: @ | thickness diagonal 200: # | thickness curves 200: @

## hole outside its letter
- caps: surprise 24: Q | random 1: BDOQ | random 3: ABDEFHIKNOPQRTWZ | random 4: KMNVWXYZ | random 5: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 7: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 9: ARSX | random 10: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 11: ABCDEGHIJKLMNOPQRSTUWXYZ | random 12: ABCDEFGHIJKLMNPRSTUVWXYZ | random 13: ABDOPQR | random 14: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 15: ABCDGHJKLMNPQRSTUVWXYZ | random 16: BDFJOPQRSUVW | ... 31 more
- lower: surprise 24: qsx | random 1: bdoq | random 3: abdefhiknopqrtwz | random 4: kmnvwxyz | random 5: abcdefghijklmnopqrstuvwxyz | random 7: abcdefghijklmnopqrstuvwxyz | random 9: arsx | random 10: abcdefghijklmnopqrstuvwxyz | random 11: abcdeghijklmnopqrstuvwxyz | random 12: abcdefghijklmnprstuvwxyz | random 13: abdopqr | random 14: abcdefghijklmnopqrstuvwxyz | random 15: abcdghjklmnpqrstuvwxyz | random 16: bdfjopqrsuvw | ... 31 more
- digits: thickness curves 200: 69 | surprise 24: 38 | random 1: 068 | random 3: 015689 | random 4: 27 | random 5: 0123456789 | random 7: 0123456789 | random 10: 0123456789 | random 11: 0123456789 | random 12: 12345679 | random 13: 089 | random 14: 0123456789 | random 15: 123456789 | random 16: 046789 | ... 31 more
- punct: surprise 24: ,&@ | random 1: ,;!?@ | random 3: @# | random 4: ?# | random 5: .,;:!?'"-)&@# | random 6: @ | random 7: .,;:!?'"-()&@# | random 9: ,;&@# | random 10: .,;:!?'"-()&@# | random 11: .,;:!?'"-()&@# | random 12: .,;:!?'"-()&@# | random 13: @# | random 14: .;:!?'"-()&@# | random 15: ,;!?'"-()&@# | ... 35 more

## letter almost gone (<15% of its ink)
- caps: random 1: JL | random 3: O | random 11: MNOPQ | random 12: E | random 13: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 14: GJQS | random 15: ABDGJMNOPQUV | random 16: GJSU | random 17: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 25: FS | random 29: CEFGKMNPQTY | random 30: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 31: CEFGILSTZ | random 35: ABCDEGIKMOPQRSUVWX | ... 11 more
- lower: random 1: jlq | random 3: o | random 11: ahmnopq | random 12: e | random 13: abcdefghijklmnopqrstuvwxyz | random 14: gjqs | random 15: abdgjmnopquv | random 16: gjsu | random 17: abcdefghijklmnopqrstuvwxyz | random 25: fs | random 29: cefgkmnpqty | random 30: abcdefghijklmnopqrstuvwxyz | random 31: cefgilstz | random 35: abcdegikmopqrsuvwx | ... 12 more
- digits: random 11: 08 | random 13: 012345679 | random 14: 03 | random 15: 0689 | random 16: 79 | random 17: 0123456789 | random 25: 15 | random 29: 023568 | random 30: 0123456789 | random 31: 12357 | random 35: 01256789 | random 36: 012345689 | random 38: 0123456789 | random 39: 8 | ... 7 more
- punct: random 1: .;&@ | random 13: .,;!?'()&# | random 14: ,')& | random 15: @ | random 16: ?'"& | random 17: ,"()&# | random 25: ,;!' | random 29: .,!(&@# | random 30: ?()&# | random 31: .:!?()&# | random 35: .:!?"-(&# | random 36: .,;:!?'"-()&# | random 38: ?'()# | random 42: , | ... 9 more

## letter vanished
- caps: random 14: O | random 25: EI | random 29: ABDHIJLORSUVWXZ | random 35: FHLN | random 45: ABPR | random 51: H | random 53: CDGHIKLTV
- lower: random 14: o | random 25: ei | random 29: abdhijlorsuvwxz | random 35: fhln | random 45: abr | random 51: h | random 53: cdghikltv
- digits: random 14: 689 | random 29: 1479 | random 43: 8 | random 45: 89 | random 53: 0145679
- punct: random 1: , | random 12: - | random 14: @ | random 25: - | random 29: ;:?'"-) | random 31: ,;@ | random 35: ' | random 39: @ | random 45: .,;@# | random 51: .' | random 53: .:'" | random 59: .

## timing
- all styles: 94.2 s with 76 characters vs 32.8 s with A-Z (x2.87)
- random 15: 7762 ms (caps only 2616 ms)
- random 44: 5942 ms (caps only 2111 ms)
- random 10: 5906 ms (caps only 2060 ms)
- random 26: 5476 ms (caps only 1929 ms)
- random 14: 3677 ms (caps only 1270 ms)
- random 47: 2524 ms (caps only 817 ms)

## kerning
- AV: starter -10 exported 0
- To: starter -5 exported 0
- Ty: starter 0 exported 0
- Wa: starter 0 exported 0
- Te: starter 0 exported 0
- Yo: starter 0 exported 0
- LT: starter -70 exported 0
- P.: starter -20 exported 0
- r.: starter 0 exported 0
- y,: starter -50 exported 0
- av: starter -10 exported 0
- ov: starter 0 exported 0
