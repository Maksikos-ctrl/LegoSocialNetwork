package com.lego.store.common;

/** Carries a message key from messages*.properties and its arguments; resolved per request locale. */
public class NotFoundException extends RuntimeException {
    private final transient Object[] args;

    public NotFoundException(String messageKey, Object... args) {
        super(messageKey);
        this.args = args;
    }

    public Object[] getArgs() {
        return args;
    }
}
