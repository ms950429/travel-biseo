# Toggle

켜기·끄기 스위치. 알림 설정(S-10)에서 여행별 알림에 쓴다.

- props: `checked`, `onChange(next)`, `disabled`, `label`(스크린리더용 이름, 필수).
- 켜짐 `teal`, 꺼짐 `muted`(흰색 위 4.6:1), 사용할 수 없음 `disabled`. 기기 알림 권한이 없으면 모든 여행 토글을 `disabled`로 둔다.
