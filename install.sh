#!/bin/bash
# Iterleaf 설치·업데이트: 터미널에 한 줄 붙여 넣으면 된다.
#   curl -fsSL https://raw.githubusercontent.com/t2easure/Iterleaf/main/install.sh | bash
# 홈 폴더의 Iterleaf 에 받고(있으면 새 버전으로 덮어쓰되 내 데이터 data·notes 는 그대로), 바탕화면에 실행 아이콘을 만든 뒤 앱을 켠다.
set -e
DIR="$HOME/Iterleaf"
echo "Iterleaf를 받는 중이에요…"
mkdir -p "$DIR"
curl -fsSL https://github.com/t2easure/Iterleaf/archive/refs/heads/main.tar.gz | tar -xzm --strip-components 1 -C "$DIR"  # -m: 받은 시각으로 표시해 새 버전이면 다시 빌드되게
chmod +x "$DIR/시작하기.command"
# 바탕화면 실행 아이콘: 이 Mac에서 만든 파일이라 '확인되지 않은 개발자' 경고 없이 더블클릭으로 열린다
LAUNCH="$HOME/Desktop/Iterleaf 시작.command"
printf '#!/bin/bash\nexec bash "%s/시작하기.command"\n' "$DIR" > "$LAUNCH"
chmod +x "$LAUNCH"
echo "설치했어요. 다음부터는 바탕화면의 'Iterleaf 시작'을 더블클릭하면 돼요."
exec bash "$DIR/시작하기.command" < /dev/tty
