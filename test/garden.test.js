const { RiseGardenAPI } = require('../dist/api');

let api;
beforeEach(() => {
  api = new RiseGardenAPI({}, { debug: jest.fn() });
  // Stub transport before any API method runs. Never connect to a device.
  api.request = jest.fn().mockResolvedValue({ data: { at: 22.5, lamp_level: 0 } });
});

test('lists gardens through the collection endpoint', async () => {
  await api.getGardens();
  expect(api.request).toHaveBeenCalledWith('get', '/gardens');
});

test('reads the air temperature for the selected device', async () => {
  await expect(api.getCurrentTemperature(42)).resolves.toBe(22.5);
  expect(api.request).toHaveBeenCalledWith('get', '/gardens/42/device/status');
});

test('preserves a light level of zero', async () => {
  await expect(api.getLightLevel(17)).resolves.toBe(0);
  expect(api.request).toHaveBeenCalledWith('get', '/gardens/17/device/status');
});

test.each([0, 50, 100])('sends a light level of %i with acknowledgement', async (level) => {
  await api.setLightLevel(17, level);
  const [method, path, query, payload] = api.request.mock.calls[0];
  expect([method, path, query]).toEqual(['put', '/gardens/17/device/light-level', null]);
  expect(JSON.parse(payload)).toEqual({ light_level: level, wait_for_response: true });
});

test('propagates a device status error instead of reporting a reading', async () => {
  api.request.mockRejectedValueOnce(new Error('offline'));
  await expect(api.getCurrentTemperature(17)).rejects.toThrow('offline');
});
