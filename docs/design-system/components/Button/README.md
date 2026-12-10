# Button

화면의 행동을 실행하는 버튼. 주요 버튼(`primary`)은 화면에 하나만 둔다.

- props: `variant` = `primary`(기본) | `secondary` | `danger` | `text` | `text-danger`, `size` = `sm`, `full`(가로 채움), `loading`, `disabled`, `icon`(아이콘 이름), 그 밖의 button 속성.
- 삭제처럼 되돌릴 수 없는 행동의 확인 버튼은 `danger`. 이때 화면에 `primary`를 같이 두지 않는다.
- 문구는 동사로 끝낸다: 여행 만들기, 목록 만들기, 알림 켜기, 삭제. 로딩 중에는 진행형으로 바꾼다(목록 만드는 중).
- `danger`는 삭제 확인 팝업과 S-07의 "목록에서 삭제"에 쓴다. 누르면 반드시 Dialog로 확인한다. `text-danger`는 테두리 없는 빨간 글자 버튼으로, 공간이 좁을 때만 쓴다.
- `sm`은 높이 32px이지만 위아래 터치 영역을 44px까지 넓혀 둔다.
