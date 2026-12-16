# KUHP 검색·열람 시스템 계획서

> 이 문서는 [`rencana-pencarian-kuhp.md`](rencana-pencarian-kuhp.md)(인도네시아어 원본)의 한국어판입니다.
> 내용이 다를 경우 원본을 기준으로 하며, 수정할 때는 두 문서를 함께 고칩니다.
> 법률 용어(Pasal, Ayat, Buku, BAB 등)와 화면 문구는 실제 앱과 맞추기 위해 인도네시아어를 그대로 두고 괄호로 뜻을 붙였습니다.

**작업명:** `kuhp-search` — 형법전(Kitab Undang-Undang Hukum Pidana) 검색 시스템
**문서 버전:** 0.1 (계획 초안)
**작성일:** 2026년 12월 15일
**소유자:** 개인 사용자
**상태:** 구현 진행 중 — §19 구현 현황 참조 (2026년 12월 16일 갱신)

### 용어 대조

| 인도네시아어 | 한국어 | 비고 |
|---|---|---|
| KUHP | 형법전 | Kitab Undang-Undang Hukum Pidana |
| UU | 법률 | Undang-Undang. "UU 1/2023" = 2023년 법률 제1호 |
| Buku | 편 | Buku Kesatu = 제1편, Buku Kedua = 제2편 |
| BAB | 장 | |
| Bagian | 절 | |
| Paragraf | 관 | |
| Pasal | 조 | Pasal 362 = 제362조 |
| Ayat | 항 | ayat (1) = 제1항 |
| Huruf / Angka | 호 (문자 / 숫자) | a., b. / 1., 2. |
| Penjelasan | 해설 | 법률에 첨부된 공식 조문 해설 |
| Batang Tubuh | 본문 | 해설이 아닌 조문 자체 |
| MK | 헌법재판소 | Mahkamah Konstitusi |
| BPK / JDIH | 법령 공식 배포처 | 감사원 법령 DB / 법령정보망 |

---

## 1. 요약

이 시스템은 **2023년 법률 제1호 형법전(KUHP)** 의 조문을 빠르고 정확하게 검색·열람·탐색하는 로컬 웹 앱입니다.

핵심 문제는 단순합니다. KUHP 원문은 매우 길고, 여러 단계로 구성되어 있으며(편 → 장 → 절 → 관 → 조 → 항), 검색하기 어려운 공식 PDF/HTML 파일에 흩어져 있습니다. *"제362조가 뭐라고 되어 있지?"* 나 *"명예훼손은 몇 조에 있지?"* 를 알고 싶을 뿐인데 수백 쪽을 넘겨야 합니다.

이 시스템은 세 가지 핵심 요구를 해결합니다.

1. **검색** — 키워드, 구문, 조문 번호로 찾고, 관련도 순 결과와 문맥 발췌를 보여줍니다.
2. **열람** — 항과 해설까지 포함한 깔끔한 조문 화면을 제공합니다.
3. **탐색** — 목차 탐색, 클릭 가능한 조문 간 참조, 저장한 조문(북마크)을 제공합니다.

v1.0 범위: 사용자 1명, 자기 컴퓨터에서 로컬 실행, 로그인 없음, 공개 서버 없음.

> **면책:** 이 시스템은 읽기 보조 도구이며 법률 자문을 제공하지 **않습니다**.
> 공식 텍스트는 관보와 정식 공포본을 따릅니다.

---

## 2. 배경과 법적 맥락

| 항목 | 내용 |
|---|---|
| 법령 | 2023년 법률 제1호 형법전(KUHP) |
| 공포일 | 2023년 1월 2일 |
| 시행일 | 2026년 1월 2일 (공포 후 3년) |
| 구조 | 제1편(총칙), 제2편(범죄), 제3편(경범죄) *— 실제로는 2편 체계임, §19.1 참조* |
| 조문 수 | 약 624개 — **데이터 가져올 때 반드시 재확인** |
| 조문 구성 | 조 제목(있는 경우), 항, 호(문자/숫자), 조문 해설 |

**설계상 중요한 점:**

1. **두 개의 법체계가 공존합니다.** 2026년 1월 2일 이전의 행위에는 여전히 구 KUHP(Wetboek van Strafrecht)가 적용됩니다. 그래서 v1.0은 신 KUHP만 담더라도 각 조문에 `rezim`(신/구)과 `tanggal_berlaku`(시행일) 속성을 두는 것이 좋습니다. 데이터 구조는 마이그레이션 없이 구 KUHP를 추가할 수 있게 준비합니다.
2. **상호 참조가 매우 많습니다.** 조문은 "Pasal 12 ayat (2)"(제12조 제2항)나 "sebagaimana dimaksud dalam Pasal 476"(제476조에서 말하는) 같은 표현을 자주 씁니다. 이런 참조는 죽은 텍스트가 아니라 링크여야 합니다.
3. **조문 해설은 무시해도 되는 별첨이 아닙니다.** 많은 정의와 규범의 한계가 해설에만 나옵니다. 검색은 해설까지 포함해야 하고, 결과에는 텍스트 출처(본문/해설)를 표시해야 합니다.

---

## 3. 목표와 비목표

### 3.1 목표 (v1.0)

- 첫 화면에서 **2초 이내**, **3번 이내 클릭**으로 관련 조문을 찾습니다.
- 조문 텍스트를 공식 원문과 **똑같이**, 문구를 바꾸지 않고 보여줍니다.
- 맥락을 제공합니다: 그 조문이 어느 편/장/절에 있는지, 해설은 무엇인지.
- 조문 간 참조를 연결해 살아 있는 문서를 읽는 것처럼 탐색할 수 있게 합니다.
- 로컬 컴퓨터에서 완전히 오프라인으로 동작합니다.

### 3.2 비목표 (v1.0에서 의도적으로 하지 않는 것)

- 사건·판결 시스템이나 판례 데이터베이스가 아닙니다.
- 법률 의견을 주는 AI 질의응답 엔진이 아닙니다.
- 다중 사용자 앱이 아닙니다. 로그인도, 클라우드 동기화도 없습니다.
- 법령 텍스트 편집 도구가 아닙니다(앱 안의 데이터는 *읽기 전용*).
- 실제 형사 사건, 기한, 사건 문서를 다루지 않습니다.

---

## 4. 사용자와 시나리오

**페르소나:** 자기 노트북으로 작업하면서 글을 쓰거나 토론할 때 조문을 자주 찾아보는 사용자 1명(법학도, 연구자, 실무자).

### 주요 시나리오

| # | 시나리오 | 기대 흐름 |
|---|---|---|
| S1 | 조문 번호를 안다 | `362` 또는 `pasal 362` 입력 → 제362조 화면으로 바로 이동 |
| S2 | 개념을 찾는다 | `pencemaran nama baik`(명예훼손) 입력 → 발췌가 붙은 관련 조문 목록 |
| S3 | 정확한 구문을 찾는다 | `"tanpa hak"`(권한 없이) 입력 → 구문 전체가 일치하는 것만 |
| S4 | 목차로 탐색한다 | 첫 화면 → 목차 → 제2편 → 장 → 조 |
| S5 | 참조를 따라간다 | 제476조 안의 "Pasal 12 ayat (2)" 링크 클릭 → 해당 조문으로 이동 |
| S6 | 나중을 위해 저장한다 | 조문 북마크 + 개인 메모 작성 → '저장됨(Tersimpan)' 화면에 표시 |
| S7 | 글에 인용한다 | "인용 복사" 버튼 → `Pasal 362 KUHP (UU 1/2023)` + 본문이 클립보드로 |
| S8 | 검색으로 돌아간다 | 뒤로 가기를 눌러도 마지막 검색어가 유지됨 |

---

## 5. 기능 범위

우선순위는 MoSCoW 방식으로 정합니다.

### 5.1 반드시 필요 (v1.0)

| 기능 | 내용 |
|---|---|
| **전문 검색** | 본문, 항, 조문 해설에서 키워드 검색 |
| **조문 번호 검색** | `362`, `pasal 362`, `362 ayat 1` → 정확한 조문을 맨 위에 |
| **구문 검색** | 큰따옴표로 정확한 구문 검색 |
| **결과 발췌(snippet)** | 키워드가 *강조 표시*된 텍스트 조각 |
| **결과 순위** | BM25 + 가중치: 조문 번호 > 장 제목 > 조문 본문 > 해설 |
| **필터** | 편, 장, "본문만" / "해설 포함" |
| **조문 상세 화면** | 전체 텍스트, 순서대로 된 항, 조문 해설, 계층 경로(breadcrumb) |
| **목차** | 편 → 장 → 절 → 조 탐색, 목차 안에서 검색 |
| **조문 간 참조** | "Pasal N", "Pasal N ayat (M)" 자동 인식 → 링크 |
| **저장과 메모** | 조문 북마크 + 로컬 텍스트 메모 |
| **인용 복사** | 바로 붙여넣을 수 있는 인용 형식 |
| **다크/라이트 모드** | 시스템 설정을 따르되 직접 바꿀 수 있음 |
| **반응형** | 1280px 화면에서 편하고 390px에서도 읽을 수 있음 |

### 5.2 있으면 좋음 (v1.1)

- 로컬 검색 기록(최근 10개) + 입력 중 추천어
- 검색 결과를 Markdown/PDF로 내보내기
- 조문 범위 검색: `pasal 300-350`
- 필드 기반 고급 검색: `bab:"Kejahatan Terhadap Harta Kekayaan"`
- 키보드 단축키: `/` 검색창 포커스, `j`/`k` 결과 이동, `Enter` 열기

### 5.3 할 수도 있음 (v1.2 이후)

- 구 KUHP와 신 KUHP 조문 나란히 비교(구 KUHP 데이터 필요)
- 형벌 종류(징역/벌금/사형)별 조문 묶기
- 앱처럼 설치할 수 있는 PWA 모드
- 법률 용어 동의어 검색(작은 사전: "mencuri"(훔치다) → "pengambilan"(취거))

### 5.4 하지 않음 (v1.0)

- 사용자 계정, 공개 댓글, 공개 API
- 생성형 AI 연동 / 조문 자동 요약

---

## 6. 비기능 요구사항

| 분류 | 목표 |
|---|---|
| 검색 속도 | 전체 데이터(약 624개 조문) 기준 p95 < 200ms |
| 화면 로딩 시간 | 로컬에서 LCP < 1.5초 |
| 데이터베이스 크기 | < 20MB (텍스트 + FTS5 색인) |
| 텍스트 정확도 | 공식 원문과 100% 동일, 표본 검사로 확인 |
| 접근성 | WCAG 2.1 AA: 대비 4.5:1 이상, 의미 있는 랜드마크, 보이는 포커스, 결과 수에 `aria-live` |
| 개인정보 | 모든 데이터와 메모는 로컬 디스크에만 저장, 원격 수집(텔레메트리) 없음 |
| 견고성 | 인터넷 없이도 동작(글꼴은 CDN이 아닌 *자체 호스팅*) |
| 유지보수 | 데이터를 다시 가져와도 결과가 같음(멱등성) |

---

## 7. 아키텍처와 기술 스택

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js (App Router) — 프로세스 1개, 포트 1개               │
│                                                             │
│  UI (RSC + 클라이언트 컴포넌트)                             │
│    /                첫 화면 + 검색창                        │
│    /cari            검색 결과 (서버 렌더링, URL 기반)        │
│    /pasal/[nomor]   조문 상세                               │
│    /daftar-isi      계층형 목차                             │
│    /tersimpan       북마크 + 메모                           │
│                                                             │
│  데이터 접근 계층 (서버 전용)                                │
│    db/queries/*.ts  → Drizzle ORM (타입 지정)               │
│                                                             │
│  SQLite (better-sqlite3, 읽기 전용 모드)                    │
│    관계형 테이블 + FTS5 가상 테이블                         │
└─────────────────────────────────────────────────────────────┘

오프라인 스크립트 (한 번 / 데이터가 바뀔 때 실행):
  data/sumber/*.pdf|html  →  scripts/ingest.ts  →  scripts/validate.ts
                          →  scripts/seed.ts    →  data/kuhp.db
```

> 실제 구현에서는 일부가 바뀌었습니다(better-sqlite3 → `node:sqlite`, Drizzle → 순수 SQL 등). §19.1 참조.

| 계층 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 15 (App Router) | UI와 서버를 한 언어로, RSC로 클라이언트 JS 감소 |
| 언어 | TypeScript 5 (strict) | 조문 스키마가 복잡하므로 타입 필수 |
| 스타일 | Tailwind CSS v4 + shadcn/ui | 일관적이고 빠르며 접근성 확보가 쉬움 |
| 데이터베이스 | SQLite + `better-sqlite3` | 설정 불필요, 파일 하나, 로컬 데이터에 매우 빠름 |
| 검색 | SQLite **FTS5** (`unicode61` 토크나이저) | 기본 내장, BM25 내장, 추가 서비스 불필요 |
| ORM | Drizzle ORM | 타입 안전, 가벼운 마이그레이션, SQL이 그대로 보임 |
| 검증 | Zod | URL/검색어 파라미터 검증 |
| 테스트 | Vitest(단위: 파서·검색) + Playwright(e2e) | 데이터 파이프라인에 회귀 테스트 필요 |
| 패키지 매니저 | pnpm | 빠르고 디스크 절약 |
| 글꼴 | `next/font/local` (자체 호스팅) | 오프라인 동작에 필수 |

**채택하지 않은 대안:** Postgres/Elasticsearch(파일 하나짜리 데이터에 과함), 순수 클라이언트 검색(20MB 색인을 매번 내려받기엔 무거움), Python/FastAPI(프로세스 2개, 불필요).

---

## 8. 데이터 모델

### 8.1 계층

```
regulation (UU 1/2023)            법령
  └── book            Buku        편 (제1, 제2, 제3)
        └── chapter   Bab         장 (예: "재산에 대한 범죄")
              └── section  Bagian       절
                    └── subsection Paragraf  관 (선택)
                          └── article   Pasal      조
                                └── paragraph Ayat       항
                                      └── item    Huruf/Angka  호
```

### 8.2 핵심 스키마 (요약)

```ts
// db/schema.ts — 핵심 부분
export const regulations = sqliteTable('regulations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kode: text('kode').notNull().unique(),          // 'uu-1-2023'
  judul: text('judul').notNull(),                 // 제목
  nomor: text('nomor').notNull(),                 // '1'
  tahun: integer('tahun').notNull(),              // 2023
  tanggalDiundangkan: text('tanggal_diundangkan'),// 공포일
  tanggalBerlaku: text('tanggal_berlaku'),        // 시행일 '2026-01-02'
  status: text('status').notNull(),               // 'berlaku'(시행) | 'dicabut'(폐지)
  sumberUrl: text('sumber_url'),                  // 출처 URL
  checksum: text('checksum'),                     // 원본 파일 sha256
});

export const books = sqliteTable('books', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  regulationId: integer('regulation_id').notNull(),
  urutan: integer('urutan').notNull(),            // 순서 1,2,3
  judul: text('judul').notNull(),                 // 'Buku Kesatu — Ketentuan Umum'
  slug: text('slug').notNull(),
});

export const chapters = sqliteTable('chapters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookId: integer('book_id').notNull(),
  urutan: integer('urutan').notNull(),
  judul: text('judul').notNull(),
  slug: text('slug').notNull(),
});

export const sections = sqliteTable('sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chapterId: integer('chapter_id').notNull(),
  urutan: integer('urutan').notNull(),
  judul: text('judul').notNull(),                 // 'Bagian Keempat'(제4절)
});

export const articles = sqliteTable('articles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  regulationId: integer('regulation_id').notNull(),
  bookId: integer('book_id'),
  chapterId: integer('chapter_id'),
  sectionId: integer('section_id'),
  nomor: integer('nomor').notNull(),              // 362
  nomorLabel: text('nomor_label').notNull(),      // '362'
  judul: text('judul'),                           // 조 제목(있는 경우)
  teks: text('teks').notNull(),                   // 항을 합친 일반 텍스트
  segmen: text('segmen', { mode: 'json' }),       // 블록 배열: [{jenis:'ayat',nomor:1,teks:'...'}]
  penjelasan: text('penjelasan'),                 // 조문 해설(있는 경우)
  jumlahAyat: integer('jumlah_ayat').notNull().default(0), // 항 수
  rezim: text('rezim').notNull().default('baru'), // 'baru'(신) | 'lama'(구)
}, (t) => ({
  unik: uniqueIndex('articles_reg_nomor').on(t.regulationId, t.nomor),
}));

export const articleRefs = sqliteTable('article_refs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fromArticleId: integer('from_article_id').notNull(),
  toNomor: integer('to_nomor').notNull(),         // 12
  toAyat: integer('to_ayat'),                     // 2 (특정 항이 아니면 null)
  konteks: text('konteks'),                       // 'Pasal 12 ayat (2)'
});

export const bookmarks = sqliteTable('bookmarks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  articleId: integer('article_id').notNull(),
  catatan: text('catatan'),                       // 메모
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const searchHistory = sqliteTable('search_history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kueri: text('kueri').notNull(),                 // 검색어
  jumlahHasil: integer('jumlah_hasil').notNull().default(0), // 결과 수
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});
```

### 8.3 검색 색인 (FTS5)

```sql
-- 그림자 테이블; 트리거/가져오기 작업으로 채움
CREATE VIRTUAL TABLE articles_fts USING fts5(
  judul_bab,         -- 계층 맥락(장 제목), 높은 가중치
  nomor_label,       -- 'pasal 362', '362'
  judul_pasal,       -- 조 제목
  teks,              -- 본문
  penjelasan,        -- 해설
  content='',        -- contentless: 텍스트는 articles 테이블에 저장
  tokenize='unicode61 remove_diacritics 2'
);
```

가중치(BM25): `judul_bab 3.0`, `nomor_label 6.0`, `judul_pasal 2.5`, `teks 1.0`, `penjelasan 0.7`.

---

## 9. 검색 설계

### 9.1 검색어 정규화

1. 앞뒤 공백 제거, 연속 공백 정리, 소문자로 변환.
2. 번호 패턴 인식: `pasal 362`, `362`, `362 ayat 1`, `pasal 300-350`.
   → 일치하면 **바로 조회**해서 그 조문을 맨 위에 보여줍니다.
3. 구문 인식: `"tanpa hak"` → `NEAR` / 정확한 구문.
4. 나머지 검색어 → FTS5 토큰. 마지막 토큰은 **접두어 일치**(예: `pencemar*`)로 처리해 입력 중에도 결과가 나오게 합니다.
5. 정리: FTS 연산자 문자(`(`, `)`, `*`, `"`)를 제거해 검색어 오류를 막습니다.

### 9.2 순위와 표시

- BM25(FTS5) + 조문 번호가 정확히 같거나(+10) 요청한 범위 안에 있으면 가산점.
- 발췌: FTS5 `snippet()`에 `<mark>` 표시, 약 30토큰 길이, 조문당 최대 2개.
- 출처 표시: `Batang Tubuh`(본문) 또는 `Penjelasan`(해설) 배지.
- 정렬 선택: 조문 번호순, 또는 관련도순(기본값).

### 9.3 동작 예시

| 검색어 | 기대 결과 |
|---|---|
| `362` | 제362조가 맨 처음, 바로 |
| `pencurian`(절도) | "pencurian"이 들어간 모든 조문, 해설에만 언급된 것도 포함 |
| `"tanpa hak"` | 구문 전체가 일치하는 것만, 등장 밀도순 |
| `pencemaran`(훼손) | 명예훼손 관련 조문 + 소속 장이 보임 |
| `denda 500`(벌금 500) | 해당 벌금형이 있는 조문, 구조화된 필드가 있을 경우(v1.1) |
| `pasal 476 ayat 1` | 제476조 제1항으로 바로 이동, 해당 항 강조 |

---

## 10. 화면 설계

> 실제 앱 화면은 인도네시아어입니다. 아래 스케치도 화면 문구는 그대로 두었습니다.

### 10.1 첫 화면

```
┌──────────────────────────────────────────────┐
│  KUHP · UU No. 1 Tahun 2023        [☾] [⌘K]  │
│                                              │
│              Cari Pasal KUHP                 │
│   ┌────────────────────────────────────┐     │
│   │ 🔍  kata kunci, "frasa", atau 362  │     │
│   └────────────────────────────────────┘     │
│     pencemaran · pencurian · penipuan        │
│                                              │
│   Buku Kesatu · Buku Kedua · Buku Ketiga     │
│   Daftar Isi  ·  Tersimpan                   │
└──────────────────────────────────────────────┘
```
(Cari Pasal = 조문 검색, kata kunci = 키워드, Daftar Isi = 목차, Tersimpan = 저장됨)

### 10.2 검색 결과

```
Cari "pencemaran" · 12 hasil · 38 ms
[Filter: Buku ▾] [Bab ▾] [☑ termasuk penjelasan]

▸ Pasal 433 · Buku Kedua, Bab XVII — Tindak Pidana Terhadap Martabat
  ... perbuatan **pencemaran** sebagaimana dimaksud ...
  [Batang Tubuh]                    [Buka] [☆ Simpan]
```
(hasil = 결과, termasuk penjelasan = 해설 포함, Buka = 열기, Simpan = 저장)

### 10.3 조문 상세

```
Buku Kedua › Bab XXII › Bagian ... › Pasal 362
──────────────────────────────────────────────
Pasal 362
(1) Barangsiapa mengambil barang sesuatu ...
(2) ...

📎 Penjelasan Pasal 362
   ...

Rujukan: Pasal 12 ayat (2) · Pasal 476
[Salin kutipan] [☆ Simpan] [← Kembali]
```
(Rujukan = 참조, Salin kutipan = 인용 복사, Kembali = 뒤로)

- 왼쪽 열(데스크톱 1024px 이상): 접을 수 있는 목차, 현재 조문 위치 표시.
- 모바일: "Daftar Isi"(목차) 버튼으로 슬라이드 패널 열기.
- 글꼴: 한 줄 65–75자, 17–18px, 오래 읽기 편하도록 항 사이 간격을 넉넉하게.

### 10.4 키보드

`/` 검색창 포커스 · `Esc` 패널 닫기 · `j`/`k` 다음/이전 결과 · `Enter` 열기 · `s` 저장 · `c` 인용 복사.

---

## 11. 프로젝트 구조

```
kuhp-search/
├─ app/
│  ├─ layout.tsx                 # 로컬 글꼴, 테마, 랜드마크
│  ├─ page.tsx                   # 첫 화면
│  ├─ cari/page.tsx              # ?q=&buku=&bab=&penjelasan=&hal=
│  ├─ pasal/[nomor]/page.tsx     # 조문 상세 + 메타데이터
│  ├─ daftar-isi/page.tsx        # 목차
│  ├─ tersimpan/page.tsx         # 저장됨
│  └─ api/health/route.ts        # DB를 읽을 수 있는지 확인
├─ components/
│  ├─ search-box.tsx
│  ├─ result-item.tsx
│  ├─ article-body.tsx           # 항/호 블록 렌더링
│  ├─ article-ref.tsx            # 참조 링크
│  ├─ toc-tree.tsx
│  └─ ui/                        # shadcn
├─ db/
│  ├─ schema.ts
│  ├─ client.ts                  # better-sqlite3, 읽기 전용
│  └─ queries/{search,articles,toc,bookmarks}.ts
├─ scripts/
│  ├─ ingest.ts                  # PDF/HTML → 구조화 JSON
│  ├─ normalize.ts
│  ├─ validate.ts                # 조문 수, 항, 끊긴 참조 검사
│  ├─ build-fts.ts
│  └─ seed.ts
├─ data/
│  ├─ sumber/                    # 공식 원본 파일 (커밋하지 않음)
│  ├─ kuhp.json                  # ingest 결과 (커밋함, diff 가능)
│  └─ kuhp.db                    # JSON으로부터 생성
├─ tests/
│  ├─ parser.test.ts
│  ├─ search.test.ts
│  └─ e2e/flow.spec.ts
└─ README.md                     # 데이터 가져오기와 실행 방법
```

---

## 12. 데이터 파이프라인 (가장 위험한 부분)

**출처:** JDIH/관보의 2023년 법률 제1호 공식본 — 기준 파일 하나. URL과 다운로드 날짜를 `regulations` 테이블에 기록합니다.

| 단계 | 내용 | 산출물 |
|---|---|---|
| 1. 수집 | 공식 PDF/HTML을 받아 `data/sumber/`에 그대로 저장, SHA-256 계산 | 파일 + 체크섬 |
| 2. 추출 | PDF → 텍스트 (단 구분 인식, 머리말/꼬리말 제거, 항 번호 유지) | 원시 텍스트 |
| 3. 파싱 | `BAB`, `Bagian`, `Paragraf`, `Pasal N`, `(1)`, `a.`, `PENJELASAN` 패턴 인식 | `kuhp.json` |
| 4. 정규화 | 하이픈, 따옴표, 공백 통일. 단어는 절대 바꾸지 않음 | `kuhp.json` v2 |
| 5. 검증 | 조문 번호가 빠짐없이 연속, 모든 조문에 항 1개 이상, 참조 대상 조문이 존재 | 보고서 |
| 6. 색인 구축 | 관계형 테이블 + `articles_fts` 채우기 | `kuhp.db` |
| 7. 표본 검사 | 무작위 20개 + 긴 조문 5개를 PDF와 한 단어씩 비교 | 체크리스트 |

**절대 규칙:** 파이프라인은 맞춤법을 고치거나, 요약하거나, 문구를 "다듬어서는" **안 됩니다**. 원문과 다른 점은 모두 데이터 버그로 봅니다.

**자동 무결성 검사** (실패하면 가져오기 취소):

- `max(nomor) == 행 수`이고 중복 번호가 없음.
- 모든 조문에 항이 1개 이상 있음(원래 항 없이 쓰인 조문은 예외).
- 모든 `article_refs.to_nomor`가 존재하는 조문을 가리킴(아니면 경고로 보고).
- 전체 글자 수가 이전 가져오기 대비 적정 범위(±5%) 안.

---

## 13. 작업 계획

1인, 파트타임(하루 약 4시간) 기준 추정입니다.

| 단계 | 작업 | 산출물 | 예상 |
|---|---|---|---|
| **F0** | 공식 원본 수집, PDF 추출 시험, `kuhp.json` 형식 결정 | 3개 장 파싱 예시 | 2–3일 |
| **F1** | Next.js 골격, DB 스키마, 전체 가져오기 스크립트, 검증 | 완성된 `kuhp.db` + 검증 보고서 | 3–4일 |
| **F2** | 검색: 검색어 정규화, FTS5, 순위, 발췌, 필터 | `/cari` 동작 | 3일 |
| **F3** | 조문 화면, 계층 경로, 조문 간 참조, 목차 | `/pasal/[nomor]`, `/daftar-isi` | 2–3일 |
| **F4** | 북마크, 메모, 인용 복사, 검색 기록 | `/tersimpan` | 2일 |
| **F5** | 다크 테마, 반응형, 접근성, e2e 테스트, README | v1.0 출시 | 2–3일 |

**합계:** 약 14–18 작업일.

### 마일스톤

- **M1 — 데이터가 정확함:** 조문 100% 읽힘, 표본 검사 통과. *(F0–F1)*
- **M2 — 검색 가능:** 시나리오 S1–S4 성공. *(F2)*
- **M3 — 열람·탐색 가능:** 조문 간 참조 동작. *(F3)*
- **M4 — 매일 쓸 수 있음:** v1.0. *(F4–F5)*

---

## 14. 인수 기준 (v1.0)

범례: ✅ 완료·검증됨 · 🟡 구현했으나 전체 데이터로 미검증 · ⬜ 미착수

- [x] ✅ 모든 조문을 번호 누락 없이 가져오고 검증 보고서에 문제가 없음. *(조문 624/624, 해설 624개, 2편·43장, 참조 377개, 끊긴 참조 0)*
- [x] ✅ `362`, `pasal 362`, `Pasal 362 ayat (1)`이 올바른 조문을 염. *(`/pasal/362`, `/pasal/362?ayat=1#ayat-1`로 307 이동)*
- [x] ✅ `"tanpa hak"` 검색이 구문 전체 일치만 돌려줌. *(14건: 본문/해설 13건, 절 제목 1건 — 제520조)*
- [x] ✅ 모든 결과에 키워드가 강조된 발췌와 텍스트 출처가 표시됨. *(본문 / 해설 / 장·절 제목 배지, 최대 2개 발췌)*
- [x] ✅ 편/장 필터가 페이지 전체를 새로 불러오지 않고 결과를 바꿈. *(e2e: 필터 전후 같은 문서임을 확인)*
- [x] ✅ 본문 속 모든 "Pasal N" 참조가 클릭 가능하고 올바른 조문으로 이동함. *(참조 377개, 끊긴 참조 0. 예: 제2조 → 제1조 제1항. 다른 법률 참조는 링크로 만들지 않음)*
- [x] ✅ 북마크와 메모가 앱을 껐다 켜도 유지됨. *(e2e: 새 브라우저 환경에서 디스크의 메모를 읽음. `seed` 재실행 시에도 북마크 유지)*
- [x] ✅ 전체 데이터 기준 검색 시간 p95 < 200ms. *(p50 0.83ms · p95 3.75ms · 최대 9.4ms, `scripts/bench.ts`)*
- [x] ✅ 색 대비 4.5:1 이상, 키보드만으로 모든 조작 가능. *(두 테마의 모든 색 조합 4.5:1 이상, e2e로 `/` `j` `k` `Enter` 단축키 확인)*
- [x] ✅ 인터넷 없이 동작. *(외부 네트워크를 막은 상태에서 모든 페이지 200, 외부 요청 0건)*
- [x] ✅ 표본 조문 20개가 공식 PDF와 동일. *(조문 25개, 3단어 묶음 평균 일치율 96.5%. 확인한 차이는 모두 PDF의 OCR 오류, 예: `dipenrntukkan`, `(21` — `scripts/compare-pdf.mjs`)*

---

## 15. 위험과 대응

| 위험 | 영향 | 가능성 | 대응 |
|---|---|---|---|
| PDF 추출 시 항이 잘못 나뉨 | 높음 — 조문 텍스트 손상 | 높음 | 3개 장으로 먼저 시험, 패턴 기반 파서 + 회귀 테스트, 수동 표본 검사 |
| 조문 간 참조가 엉뚱하게 연결됨 | 중간 — 오해 유발 | 중간 | 참조 대상 검증, 찾지 못한 참조는 숨기지 않고 표시 |
| 공식 원문과 문구 차이 | 높음 — 신뢰도 | 낮음 | 원본 체크섬, 단어 정규화 금지, 한 단어씩 표본 검사 |
| 데이터 확장(구 KUHP, 다른 법률) | 중간 — 스키마 경직 | 중간 | v1.0부터 여러 `regulation`을 지원하는 스키마 |
| 인도네시아어 검색이 약함(접사) | 중간 — 결과 누락 | 중간 | FTS5 + 접두어로 시작, 재현율이 부족하다고 확인될 때만 어간 추출(Sastrawi) 추가 |
| 개인 메모 손실 | 중간 | 낮음 | 모든 데이터를 `kuhp.db` 한 파일에. JSON 내보내기 스크립트 + 매일 자동 백업 |
| 법령 상태 변경 | 낮음 | 낮음 | `status` + `tanggal_berlaku` 필드, 데이터가 6개월 이상 지나면 알림 표시 |

---

## 16. 미결 사항

*2026년 12월 16일 갱신.* 아래 항목은 모두 **아직 결정하지 않았고** 의도적으로 미뤄 둔 것입니다. v1.0 사용을 막는 항목은 없습니다. 필요할 때 결정하고, "결정" 칸에 결정 내용과 날짜를 적은 뒤 작업을 §17 / §19로 옮깁니다.

상태: ⏸️ 보류 · ✅ 결정됨

### 16.1 데이터와 법률

| # | 질문 | 선택지 | 권장안 | 상태 / 결정 |
|---|---|---|---|---|
| D1 | **텍스트 출처** — F1 전에 묻던 질문 | pasal.id · JDIH 법무인권부 · 관보 사본 | — | ✅ pasal.id(2023년 원문). BPK PDF는 체크섬과 표본 검사용으로만. PDF OCR이 손상되어 2026년 12월 15일 결정. |
| D2 | **원문 vs. 개정문** — KUHP 2023은 개정되었고(UU 1/2026 등) 헌법재판소 결정도 있음. 현재 앱에는 2023년 원문만 들어 있음. | (a) 원문 유지 + 안내 표시 · (b) 개정 반영 통합본 표시 · (c) 둘 다, 바뀐 조문 표시 | 먼저 (a), 이후 (c) | ⏸️ |
| D3 | **구 KUHP**(Wetboek van Strafrecht), 2026년 1월 2일 이전 행위용 | 지금 넣기 · v1.2로 미루기 · 넣지 않기 | v1.2로 미루기. 스키마는 이미 `rezim` 지원 | ⏸️ |
| D4 | **데이터 갱신** — pasal.id 내용은 언제든 바뀔 수 있음 | 수동으로 다시 가져오기 · 정기 점검(예: 매월) + 차이 보고서 | 수동. D2가 (b)/(c)로 정해지면 차이 보고서 추가 | ⏸️ |
| D5 | **`kuhp.json`의 git 커밋 여부** — pasal.id 텍스트가 담긴 약 1MB 파일 | 커밋(diff 가능하게) · 커밋하지 않음 | §11대로 커밋. 앱을 공유한다면 pasal.id 이용 조건 확인 | ⏸️ |

### 16.2 기능과 사용

| # | 질문 | 선택지 | 권장안 | 상태 / 결정 |
|---|---|---|---|---|
| F1 | **메모 내보내기/백업** | 로컬 SQLite로 충분 · 수동 JSON 내보내기/가져오기 · 매일 자동 백업 | 수동 JSON 내보내기(비용이 적고 §15 위험을 줄임) | ⏸️ |
| F2 | **다른 기기에서 접속** | `localhost`만 · 집 네트워크 + 간단한 PIN · PWA(v1.3) | 실제 필요가 생길 때까지 `localhost`만 | ⏸️ |
| F3 | **화면 언어** | 전부 인도네시아어 · 기술 용어만 영어 표기 · 2개 언어 | 전부 인도네시아어(현재 상태) | ⏸️ |
| F4 | **동의어/접사 검색** — 예: `penghinaan presiden`(대통령 모욕)은 0건. KUHP 2023이 다른 용어를 쓰기 때문(제2편 BAB II: "Martabat Presiden"(대통령의 존엄)) | 작은 동의어 사전 · 어간 추출(Sastrawi) · "이것을 찾으셨나요?" 추천 · 그대로 둠 | 작은 동의어 사전 + 0건일 때 추천. 먼저 검색 기록으로 얼마나 자주 생기는지 측정 | ⏸️ |
| F5 | **다음 v1.1 기능** (§5.2 / §17) | 입력 중 추천어 · 결과 MD/PDF 내보내기 · 필드 검색 `bab:"…"` | 입력 중 추천어(이미 있는 검색 기록 활용) | ⏸️ |
| F6 | **평소 실행 방식** | `npm run dev` · `npm run build && npm start` · Windows 시작 시 자동 실행 | `build` + `start`(더 빠르고 개발 서버 리로드 없음) | ⏸️ |

### 16.3 프로젝트 정리

| # | 질문 | 선택지 | 권장안 | 상태 / 결정 |
|---|---|---|---|---|
| K1 | **이전 세션의 조사용 스크립트**: 약 20개의 `scripts/inspect-*.mjs`, `probe-*.mjs`, `check-ratelimit.mjs`, `fetch-chunks.mjs`와 프로젝트 루트의 `*.txt`(`js-api.txt`, `js-load.txt`, `js-pen.txt`, `pen-obj.txt`, `sample-api.txt`) | 삭제 · `scripts/arsip/`로 이동 · 그대로 둠 | `scripts/arsip/`로 이동(조사 기록으로 남김) | ⏸️ |
| K2 | **`data/sumber/`의 원본 파일** (PDF 24MB, HTML, `js/`) | 전부 보관 · PDF + 캐시만 보관 | PDF + `pasalid-cache.json` 보관(오프라인 재가져오기에 충분) | ⏸️ |
| K3 | **git 저장소** — 프로젝트가 아직 git 관리 밖에 있음 | `git init` + 첫 커밋 · 그대로 둠 | 데이터 변경을 추적하도록 `git init` | ⏸️ |

---

## 17. v1.0 이후 로드맵

| 버전 | 내용 |
|---|---|
| v1.1 | 검색 기록, MD/PDF 내보내기, 조문 범위 검색, 키보드 단축키 |
| v1.2 | 구 KUHP + 구↔신 조문 비교 화면 |
| v1.3 | PWA(설치 가능, 휴대폰에서 오프라인 접근), 자동 백업 |
| v2.0 | 여러 법령(형사 관련 다른 법률), 동의어 검색, 형벌 종류별 묶기 |

> 범위 검색과 키보드 단축키는 v1.0에서 이미 구현했습니다(§19.2).

---

## 18. 맺음말

이 시스템의 가치는 기능이 아니라 **텍스트에 대한 신뢰**에 있습니다. 그래서 작업 우선순위는 *정확한 데이터 → 쉬운 검색 → 편한 열람 → 부가 기능* 순입니다. 신뢰를 높이지 않는 기능(자동 요약, 법률 의견)은 의도적으로 제외했습니다.

> 이 문서는 계획이지 약속이 아닙니다. 범위가 바뀌면 그 이유와 함께 여기에 기록해야 합니다.

---

## 19. 구현 현황

*2026년 12월 16일 갱신*

### 19.1 구현 중에 내린 결정

| 주제 | 원래 계획 | 결정 | 이유 |
|---|---|---|---|
| 텍스트 출처 | BPK 공식 PDF | **pasal.id**(2023년 원문). PDF는 체크섬용으로만 | PDF의 OCR 텍스트가 손상됨: 624개 중 548개만 추출, 76개 누락, 깨진 단어(`2O4`, `??`) |
| 데이터베이스 | `better-sqlite3` + Drizzle | Node 내장 `node:sqlite`, 순수 SQL | 네이티브 모듈 불필요. Node 24에 SQLite + FTS5가 내장됨 |
| UI | Tailwind + shadcn/ui | 직접 작성한 CSS(`globals.css`) | v1.0 범위에는 충분 |
| KUHP 구조 | 3편 | **2편 43장**(제1편 6장, 제2편 37장) | 2023년 법률 제1호 원문 기준 |
| 절과 관 | 2단계 | "section" 라벨 하나로 합침 | UI 스키마가 1단계. 잃는 정보 없음 |

### 19.2 단계별 현황

| 단계 | 상태 | 비고 |
|---|---|---|
| **F0** 출처와 JSON 형식 | ✅ | pasal.id 선택, `kuhp.json` 형식 확정 |
| **F1** 골격, 스키마, 가져오기, 검증 | ✅ | 조문 624개 + 해설. `npm run pipeline` 검증 통과 |
| **F2** 검색 | ✅ | 검색어 정규화, 번호/범위/구문, 가중치 BM25(장 제목 포함), 발췌 2개, 편/장/해설 필터, 정렬, 페이지 나누기 |
| **F3** 조문 화면과 목차 | ✅ | 항/호, 해설, 계층 경로, 나가는/들어오는 참조, `?ayat=` 강조, 목차 + 필터 |
| **F4** 북마크, 메모, 인용, 기록 | ✅ | 모두 구현. "인용 복사" 버튼 + `c` 단축키, `s`로 저장 |
| **F5** 테마, 반응형, 접근성, e2e, README | ✅ | 테마, 접근성, README. Playwright e2e 12개 통과 |
| **F6** UI/UX v1.1 개편("Legal Explorer") | ✅ | `KUHP_2023_UIUX_Improvement_Plan.md` §9와 시안 `Eksplorasi KUHP 2023 Modern-3.png` 반영: 새 디자인 토큰, 남색 헤더 + 아이콘 메뉴, 메인의 Buku 범위 선택·Buku 카드·최근 열람, 2단 목차(표시 단계에서 Bagian › Paragraf 복원), 3단 조문 화면(목차 트리, Naskah/Penjelasan 탭, 미리보기가 있는 참조 패널, 출처 카드), 하단 바(이전·다음, 글자 크기, 읽기 모드) |

### 19.3 검증 완료

- ✅ Vitest 단위 테스트 22개 통과(검색어 파서, 참조 인식, 항 분할).
- ✅ `tsc --noEmit` 오류 없음.
- ✅ ingest 버그 수정: 절이 없는 조문이 잘못된 장에 들어갈 수 있었음.
- ✅ Playwright e2e 12개 통과(S1–S7, 필터, 단축키, 테마, 404) — 2회 연속.
- ✅ 버그 수정: 북마크 저장/삭제 후 화면이 갱신되지 않음(`revalidatePath` 누락), 필터를 눌러도 바로 바뀌지 않음, SQLite에 쓸 때마다 개발 서버가 리로드됨.
- ✅ 개발 서버에서 모든 경로가 정상 응답(`/`, `/cari`, `/pasal/[n]`, `/daftar-isi`, `/tersimpan`, `/api/health`. 없는 번호 → 404 / 안내 문구).

- ✅ v1.1 UI/UX(2026-12-16): 단위 테스트 25개, e2e 16개(신규 4개: 글자 크기·읽기 모드 유지, 목차 트리·최근 열람, Bab 전체 펼치기/접기, 320px 가로 스크롤 없음). 새 색 조합 대비 모두 4.5:1 이상.

### 19.4 남은 작업

v1.0 인수 기준을 모두 충족했습니다. 남은 것:

1. 이전 조사용 스크립트 정리(`scripts/inspect-*`, `probe-*`, 프로젝트 루트의 `*.txt`) — §16.3 K1.
2. §16 미결 사항(원문 vs. 개정문, 구 KUHP, 휴대폰 접속, 메모 내보내기 등).
3. v1.1 로드맵(§17): MD/PDF 내보내기, 입력 중 추천어.
4. UI/UX 계획 잔여분(UI/UX 계획서 §9.1): 입력 중 자동완성, 참조 호버 미리보기, 기록 끄기, 저장 목록 검색·정렬·태그, JSON 내보내기/가져오기, 자동 접근성 검사(axe).
