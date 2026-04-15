/**
 * Smokey Fluid Cursor 라이브러리 패치
 * Canvas의 div 영역을 매 프레임 지워서 벽 효과 구현
 */

(function() {
    'use strict';

    const canvas = document.getElementById('smokey-fluid-canvas');
    if (!canvas) {
        console.warn('Canvas not found');
        return;
    }

    const ctx = canvas.getContext('2d');
    let collisionDivs = [];
    let lastUpdate = 0;
    const UPDATE_INTERVAL = 500; // 500ms마다 div 목록 업데이트

    function updateCollisionDivs() {
        // 포트폴리오 컨테이너와 버튼을 충돌 대상으로 지정
        collisionDivs = Array.from(document.querySelectorAll('.portfolio-container, .selection-btn')).filter(div => {
            const style = window.getComputedStyle(div);
            const display = style.display;
            const visibility = style.visibility;
            const opacity = parseFloat(style.opacity);

            // 보이는 요소만 포함
            return display !== 'none' && visibility !== 'hidden' && opacity > 0 &&
                   (div.offsetWidth > 0 && div.offsetHeight > 0);
        });
    }

    /**
     * Canvas에서 div 영역 제거 (효과가 들어오지 않도록)
     */
    function clearCollisionAreas() {
        for (let div of collisionDivs) {
            const rect = div.getBoundingClientRect();

            // div 영역 완전히 지우기
            ctx.clearRect(rect.left, rect.top, rect.width, rect.height);
        }
    }

    // 초기 업데이트
    updateCollisionDivs();

    // 별도의 루프에서 collision 영역 처리 (requestAnimationFrame을 건드리지 않음)
    function processCollisions() {
        // 주기적으로 div 목록 업데이트
        if (Date.now() - lastUpdate > UPDATE_INTERVAL) {
            updateCollisionDivs();
            lastUpdate = Date.now();
        }

        // 매 프레임마다 collision 영역 지우기
        clearCollisionAreas();
        
        // 다음 프레임 요청
        requestAnimationFrame(processCollisions);
    }

    // 라이브러리가 로드된 후 충돌 처리 시작
    window.addEventListener('DOMContentLoaded', () => {
        processCollisions();
    });

    // 이미 로드된 경우
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            processCollisions();
        });
    } else {
        processCollisions();
    }

    // 윈도우 리사이즈 이벤트
    window.addEventListener('resize', () => {
        updateCollisionDivs();
    }, { passive: true });

    console.log('Smokey Fluid Cursor collision patch loaded');
})();
