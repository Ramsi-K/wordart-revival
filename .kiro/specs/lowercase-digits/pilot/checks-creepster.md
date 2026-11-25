# creepster: 160 styles, 76 characters

| failure | caps | lower | digits | punct |
|---|---|---|---|---|
| hole outside its letter | 50 | 48 | 49 | 58 |
| stroke turned inside out | 2 | 2 | 3 | 0 |
| letter almost gone (<15% of its ink) | 22 | 22 | 22 | 27 |
| letter vanished | 9 | 9 | 8 | 20 |

(numbers are how many of the styles hit that failure in that group)

## hole outside its letter
- caps: thickness inner 200: AD | surprise 17: R | surprise 24: ABCEFGHIJKLMNOPRSTUVWXYZ | random 1: BDOQ | random 3: ABCDEFGHIKLMNOPQRSTVWXYZ | random 4: RX | random 5: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 6: R | random 7: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 9: ABCDEFGHJKLMNOPQRSUVWXZ | random 10: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 11: ACDEGHIJKLMNOPQRSWZ | random 12: U | random 13: ABDOPQR | ... 36 more
- lower: thickness inner 200: abdqr | surprise 24: abcdeghijlmoprstuvwxz | random 1: abdoqr | random 3: abcdefghiklmnopqrstuvwxyz | random 4: dijlsw | random 5: abcdefghijklmnoqrstuvwxyz | random 6: p | random 7: abcdefghijklmnopqrstuvwxyz | random 9: abcdeghijkmnpqrsuwxz | random 10: abcdefghijklmnopqrstuvwxyz | random 11: bcdefghijklopqrsuwxz | random 12: r | random 13: abdopqr | random 14: abcdefghijklmnopqrstuvwxyz | ... 34 more
- digits: thickness curves 200: 68 | thickness inner 200: 48 | surprise 24: 23456789 | random 1: 0468 | random 3: 0123456789 | random 4: 8 | random 5: 0123456789 | random 6: 0 | random 7: 0123456789 | random 9: 23459 | random 10: 0123456789 | random 11: 0123456789 | random 12: 6 | random 13: 04689 | ... 35 more
- punct: pixel 40: @ | pixel 120: &@# | outline 60: : | outline 120: : | inline 40/80: : | thickness curves 200: &@ | thickness inner 200: &# | surprise 16: @ | surprise 18: @ | surprise 24: .,;:!?-()&@# | random 1: ,;)&@# | random 2: ;: | random 3: !)&@# | random 4: @ | ... 44 more

## stroke turned inside out
- caps: thickness curves 200: O | thickness top 200: R
- lower: thickness curves 200: q | thickness top 200: b
- digits: thickness curves 200: 0 | thickness top 200: 8 | thickness inner 200: 0

## letter almost gone (<15% of its ink)
- caps: random 1: ABCGJLSXZ | random 10: DOQ | random 13: ABEFIJLOQSTUVXYZ | random 15: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 16: ACEFGJMR | random 17: BDEIKLOPQV | random 21: B | random 26: DOQ | random 29: ACFGHJLMNPQRSWXZ | random 30: ABDOPQR | random 31: ABEFHIKMRTVW | random 35: CDGIKNPQRTUWXYZ | random 36: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 38: ABCDNOPQRW | ... 8 more
- lower: random 1: abcdegjlqrsz | random 7: j | random 10: pq | random 13: finqrstxz | random 15: abcdefghijklmnopqrtuvwxyz | random 16: cintuz | random 17: abdhijklnopqrsux | random 26: moq | random 29: bcdeghjlnqrsvwyz | random 30: abdopqr | random 31: bfhimnrtuvw | random 35: bcefhkmnoqrsuvwxy | random 36: bcefghikmnoprtuvwxyz | random 38: abdopqru | ... 8 more
- digits: random 1: 023568 | random 10: 0 | random 13: 234579 | random 15: 012345678 | random 16: 347 | random 17: 017 | random 26: 0 | random 28: 89 | random 29: 1345689 | random 30: 048 | random 31: 1789 | random 35: 0135 | random 36: 123457 | random 38: 046789 | ... 8 more
- punct: shape funnel: ., | shape diamond: ., | shape heart: ., | random 1: -(@# | random 13: .,? | random 14: ; | random 15: ? | random 16: ?- | random 17: ; | random 20: - | random 28: & | random 29: ,;:!?'"()@# | random 31: ? | random 32: "-( | ... 13 more

## letter vanished
- caps: random 14: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 29: BDEIKOTUVY | random 31: CGJLSXYZ | random 35: FV | random 39: BP | random 43: ABCDEFGHIJKLMNOPQRSTUVWXYZ | random 45: ABDGJOPR | random 49: BDOPU | random 53: BCDIJKLOUXZ
- lower: random 14: abcdefghijklmnopqrstuvwxyz | random 29: afikmoptux | random 31: cegjklsxyz | random 35: pt | random 39: b | random 43: abcdefghijklmnopqrstuvwxyz | random 45: abdjlopqrz | random 49: bdiopr | random 53: cdgijklqswy
- digits: random 14: 0123456789 | random 29: 027 | random 31: 2356 | random 39: 68 | random 43: 0123456789 | random 45: 489 | random 49: 048 | random 53: 023679
- punct: random 1: ,;)& | random 7: .' | random 14: ,!?'-()&@# | random 17: , | random 21: & | random 25: - | random 28: ' | random 29: -& | random 31: ,;'"()&@# | random 35: ,'"-) | random 39: '"()&@# | random 42: .,;:'- | random 43: ,!?-()&@# | random 44: .:- | ... 6 more

## timing
- all styles: 517.1 s with 76 characters vs 189.6 s with A-Z (x2.73)
- random 44: 35020 ms (caps only 11552 ms)
- random 10: 26991 ms (caps only 9107 ms)
- random 26: 24459 ms (caps only 9630 ms)
- random 22: 23284 ms (caps only 10358 ms)
- random 15: 21366 ms (caps only 10191 ms)
- random 9: 19302 ms (caps only 7140 ms)

## kerning
- AV: starter -15 exported 0
- To: starter 0 exported 0
- Ty: starter 0 exported 0
- Wa: starter -10 exported 0
- Te: starter 0 exported 0
- Yo: starter 0 exported 0
- LT: starter -31 exported 0
- P.: starter -102 exported 0
- r.: starter 0 exported 0
- y,: starter -72 exported 0
- av: starter -10 exported 0
- ov: starter -5 exported 0
