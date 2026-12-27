import asyncio


class ConnectionManager:
    def __init__(self):
        self.connections = {}
        self.lock = asyncio.Lock()

    def subscribe(self, match_id):
        queue = asyncio.Queue(maxsize=1000)
        self.connections.setdefault(match_id, set()).add(queue)
        return queue

    def unsubscribe(self, match_id, queue):
        self.connections.get(match_id, set()).discard(queue)

    def broadcast(self, match_id, message):
        for queue in list(self.connections.get(match_id, set())):
            try:
                queue.put_nowait(message)
            except asyncio.QueueFull:
                self.unsubscribe(match_id, queue)
                while not queue.empty():
                    queue.get_nowait()
                queue.put_nowait(None)


manager = ConnectionManager()
