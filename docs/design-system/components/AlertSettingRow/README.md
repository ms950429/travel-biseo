# AlertSettingRow

알림 설정(S-10)의 한 줄. 맨 위에 이 기기의 권한 상태, 그 아래 여행마다 시각과 켜기·끄기.

- props(권한 줄): `kind: 'permission'`, `permission` = `granted` | `denied`.
- props(여행 줄): `trip`, `on`, `hour`(0~23), `locked`(기기 권한이 없을 때), `onToggle`, `onHour`.
- 기기 권한이 꺼져 있으면 모든 여행 줄을 `locked`로 두고, 위에 NotificationPrompt `blocked`를 함께 둔다. 권한은 기기 단위라 두 여행 알림이 모두 멈춘다.
- 권한을 아직 묻지 않았으면 권한 줄 대신 NotificationPrompt `off`, 아이폰 웹이면 NotificationPrompt `ios`, 웹 푸시를 받을 수 없는 브라우저(카카오톡 등 앱 안 브라우저)면 NotificationPrompt `unsupported`를 두고 여행 줄을 `locked`로 둔다.
- 진행 중인 여행이 없으면 EmptyState("진행 중인 여행이 없어요." / "여행을 만들면 여행마다 알림을 정할 수 있어요.")를 둔다.
- 여행 줄의 부제는 켜져 있으면 "오늘 할 일이 있는 날, 하루 한 번", 꺼져 있으면 "알림 꺼짐"이다. 못 끝낸 이전 할 일을 다시 알린다는 규칙은 화면 아래 안내 문구에 쓴다.
- 저장 버튼은 없다. 켜기·끄기와 시각을 바꾸는 즉시 저장하고, 실패하면 바꾸기 전으로 되돌린 뒤 Notice(`error`)를 띄운다.
- 지난 여행은 이 목록에 나오지 않는다.
