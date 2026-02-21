# Database Schema & Logic

Reference for the Paperless Warehouse database and business rules.

---

## Tables

### `shift_events`

Attendance clock-in/clock-out events. Each row is one event; pairs of CLOCK_IN → CLOCK_OUT form a “session.”

| Column          | Type    | Description                    |
|-----------------|---------|--------------------------------|
| `id`            | INTEGER | Primary key                    |
| `employee_id`   | TEXT    | Employee identifier            |
| `employee_name` | TEXT    | Display name                   |
| `shift_type`    | TEXT    | e.g. Morning, Afternoon, Night |
| `event_type`    | TEXT    | `CLOCK_IN` or `CLOCK_OUT`      |
| `timestamp`     | TEXT    | ISO 8601 datetime              |

**Indexes:** `timestamp`, `(employee_id, date(timestamp))`

---

### `employees`

Employees used in Attendance and as inspectors in Inspection.

| Column        | Type    | Description     |
|---------------|---------|-----------------|
| `id`          | INTEGER | Primary key     |
| `employee_id` | TEXT    | Unique ID       |
| `name`        | TEXT    | Full name       |

---

### `projects`

Optional project for inspection records.

| Column       | Type    | Description |
|--------------|---------|-------------|
| `id`         | INTEGER | Primary key |
| `project_id` | TEXT    | Unique ID   |
| `name`       | TEXT    | Name        |

---

### `inspection_records`

Inspection log: inspector, date, LP, part, good/bad counts.

| Column          | Type    | Description                          |
|-----------------|---------|--------------------------------------|
| `id`            | INTEGER | Primary key                          |
| `inspector_name`| TEXT    | Who performed inspection             |
| `record_date`   | TEXT    | YYYY-MM-DD                           |
| `project_id`    | TEXT    | Optional, links to projects         |
| `lp_number`     | TEXT    | LP ID (scan or manual), any length  |
| `part_number`   | TEXT    | Part number                          |
| `good_parts`    | INTEGER | ≥ 0                                  |
| `bad_parts`     | INTEGER | ≥ 0, default 0                      |
| `total_parts`   | INTEGER | Stored as good_parts + bad_parts     |
| `created_at`    | TEXT    | ISO 8601 when record was saved      |

**Index:** `record_date`

---

## Attendance logic

- **Events model:** Employees can clock in/out multiple times per day (shift start, lunch, breaks). We store each transition as an event, not a single clock-in time.
- **Sessions:** Consecutive CLOCK_IN then CLOCK_OUT form one session. Total hours today = sum of (session end − session start) for all such pairs on the current day.
- **UI:** “Today’s Events” lists sessions; “Total” shows human-readable duration (e.g. *2 hours 30 mins*).

---

## Inspection logic

- **Total parts:** Always `good_parts + bad_parts`. Stored in `total_parts`; UI does not allow editing Total directly.
- **LP number:** No length limit; UI shows a character counter. Scan (QR/barcode) or type.
- **Sticky fields (frontend only):** “Reuse for next log” for Date and Part Number is in-memory only. When checked and the form is submitted, the next new form pre-fills those values. Not stored in the DB.

---

## Logic flow summary

| Module     | Action                  | Backend / logic |
|------------|-------------------------|-----------------|
| Attendance | Add clock in/out        | Insert into `shift_events` with `event_type`, `timestamp`. |
| Attendance | Hours today             | Query today’s events; pair CLOCK_IN with next CLOCK_OUT; sum durations. |
| Employees  | Add / edit / delete     | CRUD on `employees`. |
| Projects   | Add / edit / delete     | CRUD on `projects`. |
| Inspection | Submit record           | Set `total_parts = good_parts + bad_parts`; insert into `inspection_records`. |
| Inspection | Sticky date/part number| Frontend only: pre-fill from last submitted values when “Reuse for next log” was checked. |
