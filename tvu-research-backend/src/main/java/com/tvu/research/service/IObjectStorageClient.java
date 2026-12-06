package com.tvu.research.service;

public interface IObjectStorageClient {

    record StoredObject(String provider, String storageKey) {}

    StoredObject putObject(String relativeKey, byte[] content, String contentType);

    byte[] getObject(String provider, String storageKey);

    void deleteObject(String provider, String storageKey);
}
