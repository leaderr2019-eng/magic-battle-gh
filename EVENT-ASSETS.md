# Картинки для события и Бурума — промпты

Общее: файлы кладутся в указанные папки с точными именами в формате **WebP с прозрачным фоном**. Все картинки для окна события необязательны: пока файла нет, игра показывает оформление из CSS; положили файл — он подхватывается сам (после Ctrl+F5).

## Общий стиль (добавляйте в начало каждого промпта)
```
Hand-painted 2D mobile fantasy RPG UI asset, thick dark brown outline (#2a160c), soft cel shading with glossy highlights, rich saturated colors, polished casual game art in the style of Hero Wars / Clash Royale, centered, front view, no text, no letters, no watermark, isolated on a plain flat bright green (#00FF00) background.
```
Если генератор умеет прозрачный фон — используйте его; если нет, просите зелёный фон (как выше) и вырежьте его. Для иконок способностей приложите как референс `assets/fx/sk_ninja_2.webp` (та же рамка).

---
## 1. Иконки способностей Бурума → `assets/fx/sk_burum_1.webp`, `sk_burum_2.webp`, `sk_burum_3.webp` (256×256)
Общая часть: `round ability icon, ornate gold frame with a red ruby diamond gem at top, bottom, left and right, dark navy-black circular interior, same frame as the reference image, subject centered inside the dark circle:`

1. **Удар посохом:** `a gnarled oak druid staff topped with a glowing golden acorn, mid-swing, a curved cream-gold motion arc trail behind it, a few green leaves flying, dynamic diagonal composition`
2. **Целебный мёд:** `a clay honey jar with a wooden lid and golden honey dripping down, soft green-gold healing sparkles and tiny leaves swirling around, two cute little bees, warm magical glow`
3. **Кора-защитница:** `a round shield made of a thick oak bark plate with fresh green leaves growing along its edge, surrounded by a soft glowing green-gold protective aura and small sparkles`

## 2. Значок события на главном экране → `assets/ui/ev_icon.webp` (256×256)
`round event emblem: a frozen blue ice-crystal castle tower with a bright glowing snowflake above it and two crossed icy swords behind, set in a silver-blue frosted circular frame with gold trim and four small ruby gems, cold cyan glow, drifting snow sparkles, dark outline, the emblem fills the whole square`

---
## 3. Окно события (все необязательные)

| Файл (`assets/ui/`) | Размер | Промпт (после общего стиля) |
|---|---|---|
| `ev_title.webp` | 1024×256 | `horizontal ice-carved ribbon banner, pale blue frosted crystal with silver and gold edges, icicles hanging from the bottom edge, snowflake ornaments on both ends, completely EMPTY center area for text` |
| `ev_pedestal.webp` | 512×200 | `round podium for a character to stand on, seen from a slightly raised angle, frozen blue crystal base with glowing cyan rim, snow patches and sparkles, empty flat top surface` |
| `ev_rail.webp` | 256×72, бесшовная по горизонтали | `seamless horizontally tileable straight horizontal bar, a frozen groove carved in dark navy ice with a frosty silver-blue rim, EMPTY and dark inside, flat side view, left and right edges match perfectly` |
| `ev_rail_fill.webp` | 256×72, бесшовная | `seamless horizontally tileable straight horizontal bar, same frozen groove FILLED with glowing electric cyan-blue magical liquid ice, bright highlights, left and right edges match perfectly` |
| `ev_node_locked.webp` | 128×128 | `round level medal, dull steel-gray frosted ice with a silver rim, EMPTY center (no number), looks locked and inactive` |
| `ev_node_next.webp` | 128×128 | `round level medal, bright golden rim and warm glowing light, icy blue center, EMPTY center (no number), looks active and special` |
| `ev_node_done.webp` | 128×128 | `round level medal, emerald-green glowing gem center with silver-gold rim and tiny sparkles, EMPTY center (no number), looks completed` |
| `ev_card.webp` | 256×400 | `vertical reward card frame, icy parchment panel with a blue frosted-metal border and small snowflake corner ornaments, EMPTY center, rounded corners` |
| `ev_card_big.webp` | 256×400 | `vertical reward card frame, golden royal version: gold ornate border with small ruby gems and frost details, warm cream interior, EMPTY center, rounded corners` |
| `ev_check.webp` | 96×96 | `small round green check-mark badge, glossy emerald coin with a white check and a gold rim` |
| `ev_btn_go.webp` | 640×160 | `wide rounded rectangular button, glossy emerald-green with thick dark-green outline and a bright icy highlight on top, small frost ornaments at both ends, plain EMPTY center, symmetric` |
| `ev_btn_buy.webp` | 640×140 | `wide rounded rectangular button, glossy golden-yellow with thick brown outline and bright highlight on top, small snowflake ornaments at both ends, plain EMPTY center, symmetric` |
| `ev_btn_rules.webp` | 128×128 | `small round button, glossy sky-blue with silver rim and thick dark-blue outline, plain EMPTY center` |
| `ev_btn_arrow.webp` | 128×128 | `round button, glossy blue with silver rim, thick outline, plain EMPTY center` |

Подсказки: числа, названия и стрелки рисует игра, поэтому на картинках **не должно быть текста и цифр**. Карточки и кнопки растягиваются на всю область — центр делайте простым, орнамент по краям.
