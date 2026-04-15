/**
 * Interactive Background Effect
 * 
 * 마우스 움직임에 반응하는 파티클 네트워크 시스템
 * - Canvas API 기반 렌더링
 * - requestAnimationFrame을 통한 60fps 애니메이션
 * - 모바일 환경에서는 자동 비활성화
 * - 반응형 리사이즈 대응
 * 
 * @author Your Name
 * @version 1.0.0
 */

(function() {
    'use strict';

    // ===== 설정 상수 =====
    const CONFIG = {
        PARTICLE_COUNT: 100,              // 파티클 개수
        PARTICLE_SIZE: 2,                  // 파티클 크기
        PARTICLE_SPEED: 0.5,               // 파티클 기본 속도
        CONNECTION_DISTANCE: 150,          // 연결선이 그려지는 최대 거리
        MOUSE_RADIUS: 200,                 // 마우스 영향 반경
        MOUSE_REPEL_FORCE: 0.8,           // 마우스 반발력
        LINE_WIDTH: 0.5,                   // 연결선 두께
        PARTICLE_COLOR: 'rgba(255, 255, 255, 0.8)',  // 파티클 색상
        LINE_COLOR: 'rgba(255, 255, 255, 0.15)',     // 연결선 색상
        TRAIL_LENGTH: 20,                  // 마우스 트레일 길이
        TRAIL_FADE_SPEED: 0.95,           // 트레일 페이드 속도
    };

    // ===== 모바일 감지 =====
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    // 모바일에서는 실행하지 않음
    if (isMobile) {
        console.log('Mobile device detected. Interactive background disabled for performance.');
        return;
    }

    // ===== Canvas 초기화 =====
    const canvas = document.getElementById('smokey-fluid-canvas');
    const ctx = canvas.getContext('2d');
    
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    // ===== 충돌 감지를 위한 div 캐시 =====
    let collisionDivs = [];
    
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
    
    // 초기 div 캐시 업데이트
    updateCollisionDivs();
    
    /**
     * 점과 rect의 충돌 감지
     * @param {number} px - 점의 x 좌표
     * @param {number} py - 점의 y 좌표
     * @param {DOMRect} rect - div의 bounding rect
     * @returns {boolean}
     */
    function isPointInRect(px, py, rect) {
        return px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;
    }
    
    /**
     * 파티클이 div와 충돌했는지 확인 및 반사 처리
     * border-box 전체를 벽으로 인식
     * @param {Particle} particle - 파티클 객체
     */
    function handleParticleCollision(particle) {
        for (let div of collisionDivs) {
            const rect = div.getBoundingClientRect();
            const style = window.getComputedStyle(div);
            
            // border-box 전체 (rect 그대로 사용)
            const collisionRect = {
                left: rect.left,
                right: rect.right,
                top: rect.top,
                bottom: rect.bottom
            };
            
            // 파티클이 div 범위 내에 있는지 확인
            if (isPointInRect(particle.x, particle.y, collisionRect)) {
                // 파티클을 div 밖으로 밀어냄
                const centerX = (collisionRect.left + collisionRect.right) / 2;
                const centerY = (collisionRect.top + collisionRect.bottom) / 2;
                
                // div 중심에서 파티클으로의 방향 계산
                const dx = particle.x - centerX;
                const dy = particle.y - centerY;
                const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                
                // 정규화된 방향 벡터
                const normalX = dx / distance;
                const normalY = dy / distance;
                
                // 파티클을 div 경계 밖으로 밀어냄
                const pushDistance = 5;
                particle.x = Math.max(collisionRect.left - pushDistance, Math.min(collisionRect.right + pushDistance, particle.x + normalX * pushDistance));
                particle.y = Math.max(collisionRect.top - pushDistance, Math.min(collisionRect.bottom + pushDistance, particle.y + normalY * pushDistance));
                
                // 속도를 반사 방향으로 변경 (퍼지는 효과)
                const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
                particle.vx = normalX * speed * 0.8;
                particle.vy = normalY * speed * 0.8;
                
                break;
            }
        }
    }
    
    // ===== 마우스 상태 =====
    const mouse = {
        x: width / 2,
        y: height / 2,
        vx: 0,
        vy: 0,
        trail: [],  // 마우스 궤적 저장
        isMoving: false,
        lastMoveTime: 0
    };

    // ===== Particle 클래스 =====
    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = (Math.random() - 0.5) * CONFIG.PARTICLE_SPEED;
            this.vy = (Math.random() - 0.5) * CONFIG.PARTICLE_SPEED;
            this.size = CONFIG.PARTICLE_SIZE;
            this.opacity = Math.random() * 0.5 + 0.5;
        }

        /**
         * 파티클 위치 업데이트
         * - 자연스러운 움직임
         * - 마우스 상호작용 (반발 효과)
         * - 화면 경계 처리
         * - div 충돌 감지 및 반사
         */
        update() {
            // 마우스와의 거리 계산
            const dx = this.x - mouse.x;
            const dy = this.y - mouse.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // 마우스 영향권 내에 있을 때 반발력 적용
            if (distance < CONFIG.MOUSE_RADIUS) {
                const force = (CONFIG.MOUSE_RADIUS - distance) / CONFIG.MOUSE_RADIUS;
                const angle = Math.atan2(dy, dx);
                
                this.vx += Math.cos(angle) * force * CONFIG.MOUSE_REPEL_FORCE;
                this.vy += Math.sin(angle) * force * CONFIG.MOUSE_REPEL_FORCE;
            }

            // 속도 감쇠 (마찰력 효과)
            this.vx *= 0.98;
            this.vy *= 0.98;

            // 위치 업데이트
            this.x += this.vx;
            this.y += this.vy;

            // div 충돌 감지 및 처리
            handleParticleCollision(this);

            // 화면 경계 처리 (래핑)
            if (this.x < 0) this.x = width;
            if (this.x > width) this.x = 0;
            if (this.y < 0) this.y = height;
            if (this.y > height) this.y = 0;
        }

        /**
         * 파티클 렌더링
         */
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = CONFIG.PARTICLE_COLOR.replace('0.8', this.opacity.toString());
            ctx.fill();
        }
    }

    // ===== 파티클 배열 생성 =====
    const particles = [];
    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
        particles.push(new Particle());
    }

    /**
     * 파티클 간 연결선 그리기
     * - 일정 거리 내의 파티클 연결
     * - 거리에 따른 투명도 조절
     */
    function drawConnections() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                // 연결 거리 내에 있을 때만 선 그리기
                if (distance < CONFIG.CONNECTION_DISTANCE) {
                    const opacity = (1 - distance / CONFIG.CONNECTION_DISTANCE) * 0.15;
                    
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
                    ctx.lineWidth = CONFIG.LINE_WIDTH;
                    ctx.stroke();
                }
            }
        }
    }

    /**
     * 마우스 트레일 효과
     * - 마우스 궤적을 저장하고 시각화
     * - 자연스러운 페이드아웃
     */
    function drawMouseTrail() {
        if (mouse.trail.length < 2) return;

        ctx.beginPath();
        ctx.moveTo(mouse.trail[0].x, mouse.trail[0].y);

        for (let i = 1; i < mouse.trail.length; i++) {
            const point = mouse.trail[i];
            const opacity = (i / mouse.trail.length) * 0.3;
            
            ctx.lineTo(point.x, point.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(point.x, point.y);
        }
    }

    /**
     * 마우스 주변 글로우 효과
     * - 커서 위치에 부드러운 빛 번짐 효과
     */
    function drawMouseGlow() {
        const currentTime = Date.now();
        const timeSinceMove = currentTime - mouse.lastMoveTime;
        
        // 마우스가 멈춘지 500ms 이상이면 글로우 페이드아웃
        if (timeSinceMove > 500) {
            const fadeOpacity = Math.max(0, 0.15 - (timeSinceMove - 500) / 2000);
            if (fadeOpacity <= 0) return;
            
            const gradient = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 100);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${fadeOpacity})`);
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        } else {
            // 마우스가 움직이는 동안 글로우 표시
            const gradient = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 100);
            gradient.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        }
    }

    /**
     * 메인 애니메이션 루프
     * - requestAnimationFrame 기반
     * - 60fps 목표
     */
    function animate() {
        // 캔버스 완전히 초기화 (검은색 물체 제거)
        ctx.clearRect(0, 0, width, height);

        // 마우스 효과 렌더링
        drawMouseGlow();
        drawMouseTrail();

        // 파티클 업데이트 및 렌더링
        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });

        // 파티클 간 연결선 그리기
        drawConnections();

        // 다음 프레임 요청
        requestAnimationFrame(animate);
    }

    /**
     * 마우스 이벤트 핸들러
     */
    function handleMouseMove(e) {
        const prevX = mouse.x;
        const prevY = mouse.y;
        
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.lastMoveTime = Date.now();
        
        // 마우스 속도 계산
        mouse.vx = mouse.x - prevX;
        mouse.vy = mouse.y - prevY;

        // 트레일에 현재 위치 추가
        mouse.trail.push({ x: mouse.x, y: mouse.y });
        
        // 트레일 길이 제한
        if (mouse.trail.length > CONFIG.TRAIL_LENGTH) {
            mouse.trail.shift();
        }
    }

    /**
     * 윈도우 리사이즈 핸들러
     * - 캔버스 크기 재조정
     * - 파티클 위치 비율 유지
     * - 충돌 div 캐시 업데이트
     */
    function handleResize() {
        const scaleX = window.innerWidth / width;
        const scaleY = window.innerHeight / height;

        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;

        // 기존 파티클 위치를 새 화면 크기에 맞게 조정
        particles.forEach(particle => {
            particle.x *= scaleX;
            particle.y *= scaleY;
        });
        
        // 충돌 div 캐시 업데이트
        updateCollisionDivs();
    }

    /**
     * 이벤트 리스너 등록
     */
    function initEventListeners() {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('resize', handleResize);
        
        // DOM 변경 감지 (모달 열고 닫기 등)
        const observer = new MutationObserver(() => {
            updateCollisionDivs();
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'display', 'visibility', 'pointer-events']
        });
        
        // 페이지 언로드 시 이벤트 리스너 제거
        window.addEventListener('beforeunload', () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('resize', handleResize);
            observer.disconnect();
        });
    }

    /**
     * 초기화 및 실행
     */
    function init() {
        initEventListeners();
        animate();
        console.log('Interactive background initialized successfully.');
    }

    // 실행
    init();

})();
