# TripRow

여행 리스트(S-11)의 한 줄.

- props: `title`, `sub`, `status` = `live` | `ended`, `onOpen`, `editing`(편집 중), `onDelete`.
- 편집 중(`editing`)에는 줄을 눌러도 이동하지 않고, 오른쪽에 빨간 글자 "삭제"(`text-danger`)가 나온다. 누르면 Dialog로 확인한다.
- `sub`: 진행 중인 여행은 "1월 20일~23일 · D-7 · 7/26 완료"(출발 당일은 D-Day), 지난 여행은 D-n 없이 "1월 20일~23일 · 7/26 완료".
- 지난 여행은 제목을 `text-2`로 낮추고, 누르면 읽기 전용 전체 목록으로 간다.
- 여행 삭제는 편집으로 들어가 Dialog로 확인한다.
