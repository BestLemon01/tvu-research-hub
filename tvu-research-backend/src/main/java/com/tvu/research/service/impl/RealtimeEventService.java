package com.tvu.research.service.impl;

import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.security.ModuleAccess;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

@Slf4j
@Service
public class RealtimeEventService {

    private static final long SSE_TIMEOUT_MS = 30 * 60 * 1000L;
    private static final int MAX_CONNECTIONS_PER_USER = 5;
    private static final int MAX_GLOBAL_CONNECTIONS = 500;

    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe(String username, UserRole role, int tokenVersion) {
        enforceConnectionCaps(username);

        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        Subscriber subscriber = new Subscriber(emitter, username, role, tokenVersion);
        subscribers.add(subscriber);

        Runnable remove = () -> subscribers.remove(subscriber);
        emitter.onCompletion(remove);
        emitter.onTimeout(() -> {
            remove.run();
            safeComplete(emitter);
        });
        emitter.onError(ex -> remove.run());

        boolean sent = subscriber.sendEvent("connected", Map.of(
                "type", "CONNECTED",
                "user", username,
                "timestamp", Instant.now().toString()
        ));
        if (!sent) {
            remove.run();
        }
        return emitter;
    }

    public void publishAfterCommit(String module, String recordCode, String actorUsername, String summary) {
        Runnable task = () -> broadcast(module, recordCode, actorUsername, summary);
        runAfterCommit(task);
    }

    /**
     * Immediately notify and disconnect all older SSE sessions for a user whose tokenVersion is below the new version.
     */
    public void revokeUserSessionsAfterCommit(String username, int minValidTokenVersion, String reason) {
        Runnable task = () -> revokeUserSessionsNow(username, minValidTokenVersion, reason);
        runAfterCommit(task);
    }

    private void runAfterCommit(Runnable task) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    task.run();
                }
            });
        } else {
            task.run();
        }
    }

    public long activeSubscriberCount(String username) {
        return subscribers.stream()
                .filter(s -> s.username.equalsIgnoreCase(username))
                .count();
    }

    private void revokeUserSessionsNow(String username, int minValidTokenVersion, String reason) {
        if (subscribers.isEmpty() || username == null) {
            return;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "SESSION_REVOKED");
        payload.put("reason", reason);
        payload.put("timestamp", Instant.now().toString());

        for (Subscriber subscriber : subscribers) {
            if (subscriber.username.equalsIgnoreCase(username)
                    && subscriber.tokenVersion < minValidTokenVersion) {
                subscriber.sendEvent("session_revoked", payload);
                subscribers.remove(subscriber);
                safeComplete(subscriber.emitter);
            }
        }
    }

    private void broadcast(String module, String recordCode, String actorUsername, String summary) {
        if (subscribers.isEmpty()) {
            return;
        }
        String now = Instant.now().toString();

        Map<String, Object> staffPayload = new LinkedHashMap<>();
        staffPayload.put("type", "DATA_CHANGED");
        staffPayload.put("module", module);
        staffPayload.put("recordCode", recordCode);
        staffPayload.put("actor", actorUsername);
        staffPayload.put("summary", summary);
        staffPayload.put("timestamp", now);

        // Full summary only to roles that own the module (cross-unit staff get a bare refresh signal).
        Map<String, Object> piPayload = new LinkedHashMap<>();
        piPayload.put("type", "DATA_CHANGED");
        piPayload.put("module", module);
        piPayload.put("timestamp", now);

        for (Subscriber subscriber : subscribers) {
            Map<String, Object> payload = ModuleAccess.canReadModuleTrail(subscriber.role, module) ? staffPayload : piPayload;
            if (!subscriber.sendEvent("data_changed", payload)) {
                subscribers.remove(subscriber);
            }
        }
    }

    @Scheduled(fixedRate = 25_000)
    public void sendHeartbeat() {
        if (subscribers.isEmpty()) {
            return;
        }
        for (Subscriber subscriber : subscribers) {
            if (!subscriber.sendKeepalive()) {
                subscribers.remove(subscriber);
            }
        }
    }

    private void enforceConnectionCaps(String username) {
        List<Subscriber> userSubs = subscribers.stream()
                .filter(s -> s.username.equalsIgnoreCase(username))
                .toList();
        if (userSubs.size() >= MAX_CONNECTIONS_PER_USER) {
            Subscriber oldest = userSubs.get(0);
            subscribers.remove(oldest);
            safeComplete(oldest.emitter);
        }
        while (subscribers.size() >= MAX_GLOBAL_CONNECTIONS) {
            Subscriber oldest = subscribers.get(0);
            subscribers.remove(oldest);
            safeComplete(oldest.emitter);
        }
    }

    private void safeComplete(SseEmitter emitter) {
        try {
            emitter.complete();
        } catch (Exception ignored) {
        }
    }

    private static final class Subscriber {
        private final SseEmitter emitter;
        private final String username;
        private final UserRole role;
        private final int tokenVersion;

        private Subscriber(SseEmitter emitter, String username, UserRole role, int tokenVersion) {
            this.emitter = emitter;
            this.username = username;
            this.role = role;
            this.tokenVersion = tokenVersion;
        }

        private synchronized boolean sendEvent(String eventName, Object data) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(data));
                return true;
            } catch (Exception ex) {
                return false;
            }
        }

        private synchronized boolean sendKeepalive() {
            try {
                emitter.send(SseEmitter.event().comment("keepalive"));
                return true;
            } catch (Exception ex) {
                return false;
            }
        }
    }
}
