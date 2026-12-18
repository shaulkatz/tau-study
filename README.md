# אתר לימודים, רפואה אוניברסיטת תל אביב

אתר סטטי בעברית עם סיכומי לימוד לפי נושא. אין צורך בבנייה, פותחים את `index.html` בדפדפן או מפרסמים ב־GitHub Pages.

## מבנה

- `index.html` שלד הדף
- `css/app.css` עיצוב, כולל מצב כהה והתאמה לטלפון
- `js/app.js` ניווט, חיפוש, סימון נושאים שנלמדו ומצב כהה
- `data/ophthalmology.js` תוכן קורס רפואת עיניים

## הוספת קורס

יוצרים קובץ חדש בתיקיית `data`, למשל `data/psychiatry.js`, באותו מבנה:

```js
window.COURSES = window.COURSES || [];
window.COURSES.push({
  id: "psychiatry",
  title: "פסיכיאטריה",
  description: "תיאור קצר",
  topics: [
    {
      id: "schizophrenia",
      title: "סכיזופרניה",
      lead: "תקציר קצר",
      points: ["נקודה", "נקודה"],
      table: { head: ["", ""], rows: [["", ""]] },
      redFlags: ["דגל אדום"],
      questions: [{ q: "שאלה?", a: "תשובה" }]
    }
  ]
});
```

ואז מוסיפים שורת `<script src="data/psychiatry.js"></script>` ב־`index.html` לפני `js/app.js`.

## הערה

הסיכומים הם חומר עזר ללימוד עצמי ואינם תחליף לחומרי הקורס הרשמיים.
